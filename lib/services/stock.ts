import type { Prisma } from "@prisma/client";

/** Qoldiq bilan bog'liq biznes xatolari (foydalanuvchiga ko'rsatiladi) */
export class StockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StockError";
  }
}

export interface MovementInput {
  productId: string;
  warehouseId: string;
  qty: number; // musbat = kirim, manfiy = chiqim
  unitCost: number; // 1 birlik tannarxi
  documentId?: string | null;
  date?: Date;
  note?: string;
  /** false bo'lsa harakat tarixiga yozilmaydi (hujjatni bekor qilishda) */
  log?: boolean;
}

/**
 * Ombor qoldig'ini o'zgartirishning yagona nuqtasi.
 * - manfiy qoldiqqa yo'l qo'yilmaydi;
 * - kirimda o'rtacha tortilgan tannarx qayta hisoblanadi;
 * - har bir harakat StockMovement jadvaliga yoziladi.
 */
export async function applyMovement(
  tx: Prisma.TransactionClient,
  input: MovementInput
): Promise<void> {
  if (!input.qty) return;

  const stock = await tx.stock.upsert({
    where: {
      productId_warehouseId: {
        productId: input.productId,
        warehouseId: input.warehouseId,
      },
    },
    create: {
      productId: input.productId,
      warehouseId: input.warehouseId,
      qty: 0,
      avgCost: 0,
    },
    update: {},
  });

  if (stock.qty + input.qty < 0) {
    const [product, warehouse] = await Promise.all([
      tx.product.findUnique({
        where: { id: input.productId },
        select: { name: true },
      }),
      tx.warehouse.findUnique({
        where: { id: input.warehouseId },
        select: { name: true },
      }),
    ]);
    throw new StockError(
      `"${product?.name ?? "Tovar"}" uchun "${warehouse?.name ?? "ombor"}"da qoldiq yetarli emas. ` +
        `Mavjud: ${stock.qty}, talab: ${Math.abs(input.qty)}.`
    );
  }

  const newQty = stock.qty + input.qty;
  let newAvg = stock.avgCost;

  if (input.qty > 0) {
    // O'rtacha tortilgan tannarx
    newAvg = Math.round(
      (stock.qty * stock.avgCost + input.qty * Math.max(0, input.unitCost)) /
        newQty
    );
  } else if (newQty === 0) {
    newAvg = 0;
  } else if (input.qty < 0) {
    // Chiqimda tannarx og'irlik bo'yicha kamayadi. Bu kirim hujjati bekor
    // qilinganda oldingi o'rtacha tannarxni tiklash imkonini beradi.
    newAvg = Math.round(
      (stock.qty * stock.avgCost + input.qty * Math.max(0, input.unitCost)) /
        newQty
    );
  }

  await tx.stock.update({
    where: { id: stock.id },
    data: { qty: newQty, avgCost: Math.max(0, newAvg) },
  });

  if (input.log !== false) {
    await tx.stockMovement.create({
      data: {
        productId: input.productId,
        warehouseId: input.warehouseId,
        qty: input.qty,
        cost: Math.max(0, input.unitCost),
        documentId: input.documentId ?? null,
        date: input.date ?? new Date(),
        note: input.note ?? null,
      },
    });
  }
}

/** Mahsulotning aniq ombordagi qoldig'i */
export async function getStockLevel(
  tx: Prisma.TransactionClient,
  productId: string,
  warehouseId: string
): Promise<{ qty: number; avgCost: number }> {
  const stock = await tx.stock.findUnique({
    where: { productId_warehouseId: { productId, warehouseId } },
  });
  return { qty: stock?.qty ?? 0, avgCost: stock?.avgCost ?? 0 };
}
