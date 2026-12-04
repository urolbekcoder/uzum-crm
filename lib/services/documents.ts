import type { Prisma } from "@prisma/client";
import { prisma } from "../db";
import {
  DOC_TYPES,
  ORDER_STATUS_KEYS,
  type DocType,
  type OrderStatus,
} from "../constants";
import { applyMovement } from "./stock";
import { parseDateInput } from "../utils";

/** Biznes-qoida buzilishi (foydalanuvchiga ko'rsatiladi) */
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export interface DocItemInput {
  productId: string;
  qty?: number;
  actualQty?: number;
  price?: number;
  cost?: number;
  commission?: number;
  logistics?: number;
}

export interface CreateDocumentInput {
  type: DocType;
  date?: string | Date;
  comment?: string | null;
  status?: string | null;
  channel?: string | null;
  warehouseFromId?: string | null;
  warehouseToId?: string | null;
  counterpartyId?: string | null;
  parentId?: string | null;
  externalId?: string | null;
  source?: string;
  items: DocItemInput[];
}

interface PreparedRow {
  productId: string;
  qty: number;
  actualQty: number | null;
  price: number;
  unitCost: number;
  amount: number;
  commission: number;
  logistics: number;
  movements: Array<{ warehouseId: string; qty: number }>;
}

function toInt(
  value: unknown,
  field: string,
  opts: { min?: number } = {}
): number {
  const n = Math.round(Number(value ?? 0));
  if (!Number.isFinite(n)) throw new ValidationError(`${field} noto'g'ri kiritilgan`);
  if (opts.min !== undefined && n < opts.min) {
    throw new ValidationError(`${field} ${opts.min} dan kichik bo'lmasligi kerak`);
  }
  return n;
}

/** Hujjat raqamini generatsiya qilish: KIR-000001 */
async function nextDocumentNumber(
  tx: Prisma.TransactionClient,
  type: DocType
): Promise<string> {
  const prefix = DOC_TYPES[type].prefix;
  const count = await tx.document.count({ where: { type } });
  let n = count + 1;
  for (let i = 0; i < 10000; i++) {
    const number = `${prefix}-${String(n).padStart(6, "0")}`;
    const exists = await tx.document.findUnique({
      where: { number },
      select: { id: true },
    });
    if (!exists) return number;
    n++;
  }
  throw new ValidationError("Hujjat raqamini generatsiya qilib bo'lmadi");
}

/**
 * Barcha ombor hujjatlarini yaratishning yagona servisi.
 * Qoldiqlar faqat shu funksiya orqali (StockMovement orqali) o'zgaradi.
 */
export async function createDocument(input: CreateDocumentInput) {
  const type = input.type;
  if (!(type in DOC_TYPES)) throw new ValidationError("Hujjat turi noto'g'ri");

  return prisma.$transaction(
    async (tx) => {
      const date = parseDateInput(input.date ?? new Date());
      if (!input.items?.length) {
        throw new ValidationError("Kamida bitta tovar qatorini to'ldiring");
      }

      // Tovarlar
      const productIds = [...new Set(input.items.map((i) => i.productId).filter(Boolean))];
      if (!productIds.length) throw new ValidationError("Tovarlar tanlanmagan");
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
      });
      if (products.length !== productIds.length) {
        throw new ValidationError("Ba'zi tovarlar topilmadi. Sahifani yangilang.");
      }
      const pmap = new Map(products.map((p) => [p.id, p]));

      const seen = new Set<string>();
      for (const item of input.items) {
        if (seen.has(item.productId)) {
          throw new ValidationError(
            "Bir xil tovar bitta hujjatda ikki marta qo'shilmasligi kerak"
          );
        }
        seen.add(item.productId);
      }

      // Omborlar
      const warehouses = await tx.warehouse.findMany();
      const wmap = new Map(warehouses.map((w) => [w.id, w]));
      const personal = warehouses.find((w) => w.type === "PERSONAL");
      const fbo = warehouses.find((w) => w.type === "FBO");

      let warehouseFromId = input.warehouseFromId || null;
      let warehouseToId = input.warehouseToId || null;

      if (type === "INCOME") {
        warehouseToId = warehouseToId || personal?.id || null;
        if (!warehouseToId) throw new ValidationError("Qabul qiluvchi omborni tanlang");
      }
      if (type === "TRANSFER") {
        warehouseFromId = warehouseFromId || personal?.id || null;
        warehouseToId = warehouseToId || fbo?.id || null;
        if (!warehouseFromId || !warehouseToId)
          throw new ValidationError("Qaysi ombordan qaysi omborga ko'chirishni tanlang");
        if (warehouseFromId === warehouseToId)
          throw new ValidationError("Manba va qabul qiluvchi ombor bir xil bo'lmasligi kerak");
      }
      if (type === "SALE") {
        warehouseFromId = warehouseFromId || fbo?.id || personal?.id || null;
        if (!warehouseFromId) throw new ValidationError("Sotuv omborini tanlang");
      }
      if (type === "RETURN") {
        warehouseToId = warehouseToId || fbo?.id || personal?.id || null;
        if (!warehouseToId) throw new ValidationError("Qaytarish omborini tanlang");
      }
      if (type === "WRITE_OFF") {
        warehouseFromId = warehouseFromId || personal?.id || null;
        if (!warehouseFromId) throw new ValidationError("Omborni tanlang");
      }
      if (type === "INVENTORY") {
        warehouseToId = warehouseToId || personal?.id || null;
        if (!warehouseToId) throw new ValidationError("Inventarizatsiya omborini tanlang");
      }

      if (warehouseFromId && !wmap.has(warehouseFromId))
        throw new ValidationError("Manba ombor topilmadi");
      if (warehouseToId && !wmap.has(warehouseToId))
        throw new ValidationError("Qabul qiluvchi ombor topilmadi");

      let totalAmount = 0;
      let totalCost = 0;
      let commission = 0;
      let logistics = 0;
      const prepared: PreparedRow[] = [];

      const stockOf = async (productId: string, warehouseId: string) => {
        const s = await tx.stock.findUnique({
          where: { productId_warehouseId: { productId, warehouseId } },
        });
        return { qty: s?.qty ?? 0, avgCost: s?.avgCost ?? 0 };
      };

      for (const raw of input.items) {
        const product = pmap.get(raw.productId)!;

        if (type === "INCOME") {
          const qty = toInt(raw.qty, "Soni", { min: 1 });
          const price = toInt(raw.price, "Kelish narxi", { min: 0 });
          const amount = qty * price;
          prepared.push({
            productId: product.id,
            qty,
            actualQty: null,
            price,
            unitCost: price,
            amount,
            commission: 0,
            logistics: 0,
            movements: [{ warehouseId: warehouseToId!, qty }],
          });
          totalAmount += amount;
          totalCost += amount;
          continue;
        }

        if (type === "TRANSFER") {
          const qty = toInt(raw.qty, "Soni", { min: 1 });
          const stock = await stockOf(product.id, warehouseFromId!);
          prepared.push({
            productId: product.id,
            qty,
            actualQty: null,
            price: stock.avgCost,
            unitCost: stock.avgCost,
            amount: 0,
            commission: 0,
            logistics: 0,
            movements: [
              { warehouseId: warehouseFromId!, qty: -qty },
              { warehouseId: warehouseToId!, qty },
            ],
          });
          totalCost += qty * stock.avgCost;
          continue;
        }

        if (type === "SALE") {
          const qty = toInt(raw.qty, "Soni", { min: 1 });
          const price =
            raw.price !== undefined && raw.price !== null
              ? toInt(raw.price, "Sotuv narxi", { min: 0 })
              : product.salePrice;
          const amount = qty * price;
          const comm =
            raw.commission !== undefined && raw.commission !== null
              ? toInt(raw.commission, "Komissiya", { min: 0 })
              : Math.round((amount * product.commissionPercent) / 100);
          const logi =
            raw.logistics !== undefined && raw.logistics !== null
              ? toInt(raw.logistics, "Logistika", { min: 0 })
              : product.logisticsCost * qty;
          const stock = await stockOf(product.id, warehouseFromId!);
          prepared.push({
            productId: product.id,
            qty,
            actualQty: null,
            price,
            unitCost: stock.avgCost,
            amount,
            commission: comm,
            logistics: logi,
            movements: [{ warehouseId: warehouseFromId!, qty: -qty }],
          });
          totalAmount += amount;
          totalCost += qty * stock.avgCost;
          commission += comm;
          logistics += logi;
          continue;
        }

        if (type === "RETURN") {
          const qty = toInt(raw.qty, "Soni", { min: 1 });
          const price =
            raw.price !== undefined && raw.price !== null
              ? toInt(raw.price, "Sotuv narxi", { min: 0 })
              : product.salePrice;
          const amount = qty * price;
          const comm =
            raw.commission !== undefined && raw.commission !== null
              ? toInt(raw.commission, "Komissiya", { min: 0 })
              : Math.round((amount * product.commissionPercent) / 100);
          const stock = await stockOf(product.id, warehouseToId!);
          const unitCost =
            raw.cost !== undefined && raw.cost !== null
              ? toInt(raw.cost, "Tannarx", { min: 0 })
              : stock.avgCost;
          prepared.push({
            productId: product.id,
            qty,
            actualQty: null,
            price,
            unitCost,
            amount,
            commission: comm,
            logistics: 0,
            movements: [{ warehouseId: warehouseToId!, qty }],
          });
          totalAmount += amount;
          totalCost += qty * unitCost;
          commission += comm;
          continue;
        }

        if (type === "WRITE_OFF") {
          const qty = toInt(raw.qty, "Soni", { min: 1 });
          const stock = await stockOf(product.id, warehouseFromId!);
          prepared.push({
            productId: product.id,
            qty,
            actualQty: null,
            price: stock.avgCost,
            unitCost: stock.avgCost,
            amount: 0,
            commission: 0,
            logistics: 0,
            movements: [{ warehouseId: warehouseFromId!, qty: -qty }],
          });
          totalCost += qty * stock.avgCost;
          continue;
        }

        if (type === "INVENTORY") {
          const actualQty = toInt(raw.actualQty ?? raw.qty, "Haqiqiy qoldiq", {
            min: 0,
          });
          const stock = await stockOf(product.id, warehouseToId!);
          const diff = actualQty - stock.qty;
          if (diff === 0) continue;
          prepared.push({
            productId: product.id,
            qty: diff,
            actualQty,
            price: stock.avgCost,
            unitCost: stock.avgCost,
            amount: 0,
            commission: 0,
            logistics: 0,
            movements: [{ warehouseId: warehouseToId!, qty: diff }],
          });
          totalCost += diff * stock.avgCost;
        }
      }

      if (!prepared.length) {
        throw new ValidationError(
          type === "INVENTORY"
            ? "Barcha qoldiqlar mos keladi — o'zgartirish kiritilmadi"
            : "Hujjatga tovar qo'shilmagan"
        );
      }

      let profit = 0;
      if (type === "SALE") profit = totalAmount - totalCost - commission - logistics;
      else if (type === "RETURN") profit = totalCost + commission - totalAmount;
      else if (type === "WRITE_OFF") profit = -totalCost;

      let channel = input.channel || null;
      if (type === "SALE" && !channel) {
        channel = wmap.get(warehouseFromId!)?.type === "FBO" ? "FBO" : "FBS";
      }

      const number = await nextDocumentNumber(tx, type);

      const document = await tx.document.create({
        data: {
          type,
          number,
          date,
          comment: input.comment || null,
          status:
            type === "SALE"
              ? input.status && ORDER_STATUS_KEYS.includes(input.status as OrderStatus)
                ? input.status
                : "COMPLETED"
              : null,
          channel,
          warehouseFromId,
          warehouseToId,
          counterpartyId: input.counterpartyId || null,
          parentId: input.parentId || null,
          totalAmount,
          totalCost,
          commission,
          logistics,
          profit,
          externalId: input.externalId || null,
          source: input.source || "MANUAL",
        },
      });

      for (const row of prepared) {
        await tx.documentItem.create({
          data: {
            documentId: document.id,
            productId: row.productId,
            qty: row.qty,
            actualQty: row.actualQty,
            price: row.price,
            cost: row.unitCost,
            amount: row.amount,
            commission: row.commission,
            logistics: row.logistics,
          },
        });

        for (const movement of row.movements) {
          await applyMovement(tx, {
            productId: row.productId,
            warehouseId: movement.warehouseId,
            qty: movement.qty,
            unitCost: row.unitCost,
            documentId: document.id,
            date,
          });
        }
      }

      return document;
    },
    { timeout: 20000 }
  );
}

/** Hujjat harakatlarini teskari qaytarish va hujjatni o'chirish */
async function reverseAndDelete(
  tx: Prisma.TransactionClient,
  document: {
    id: string;
    date: Date;
    movements: Array<{
      productId: string;
      warehouseId: string;
      qty: number;
      cost: number;
    }>;
  }
) {
  for (const m of document.movements) {
    await applyMovement(tx, {
      productId: m.productId,
      warehouseId: m.warehouseId,
      qty: -m.qty,
      unitCost: m.cost,
      log: false,
      date: document.date,
    });
  }
  await tx.document.delete({ where: { id: document.id } });
}

/** Hujjatni o'chirish (qoldiqlar avtomatik teskari qaytariladi) */
export async function deleteDocument(id: string) {
  return prisma.$transaction(
    async (tx) => {
      const document = await tx.document.findUnique({
        where: { id },
        include: { movements: true },
      });
      if (!document) throw new ValidationError("Hujjat topilmadi");

      // Avval bog'langan vozvrat hujjatlarini bekor qilamiz
      const children = await tx.document.findMany({
        where: { parentId: id },
        include: { movements: true },
      });
      for (const child of children) await reverseAndDelete(tx, child);

      await reverseAndDelete(tx, document);
      return { ok: true };
    },
    { timeout: 20000 }
  );
}

/** Sotuv statusini o'zgartirish. RETURNED bo'lsa vozvrat hujjati avtomatik yaratiladi. */
export async function updateSaleStatus(id: string, status: string) {
  if (!ORDER_STATUS_KEYS.includes(status as OrderStatus)) {
    throw new ValidationError("Status noto'g'ri");
  }

  const sale = await prisma.document.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!sale || sale.type !== "SALE") {
    throw new ValidationError("Sotuv hujjati topilmadi");
  }
  if (sale.status === status) return sale;

  if (status === "RETURNED") {
    const existing = await prisma.document.findFirst({
      where: { type: "RETURN", parentId: sale.id },
    });
    if (!existing) {
      await createDocument({
        type: "RETURN",
        date: new Date(),
        comment: `Vozvrat: ${sale.number}`,
        warehouseToId: sale.warehouseFromId,
        parentId: sale.id,
        items: sale.items.map((i) => ({
          productId: i.productId,
          qty: i.qty,
          price: i.price,
          cost: i.cost,
          commission: i.commission,
          logistics: 0,
        })),
      });
    }
  } else {
    // Avval vozvrat qilingan bo'lsa — vozvrat hujjat(lar)ini bekor qilamiz
    const returns = await prisma.document.findMany({
      where: { type: "RETURN", parentId: sale.id },
    });
    for (const r of returns) await deleteDocument(r.id);
  }

  return prisma.document.update({ where: { id }, data: { status } });
}
