import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, guard, handleError } from "@/lib/api";
import { createDocument } from "@/lib/services/documents";
import { parseDateInput } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface ImportRow {
  orderId?: string;
  date?: string;
  sku?: string;
  qty?: number | string;
  price?: number | string;
  commission?: number | string;
  logistics?: number | string;
}

function toNum(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === "") return fallback;
  const n = Math.round(
    Number(String(value).replace(/\s/g, "").replace(/,/g, "."))
  );
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Uzum kabinetidan yuklangan hisobotni import qilish.
 * Takror import: fayl hash'i + externalId (buyurtma raqami) orqali bloklanadi.
 */
export async function POST(request: Request) {
  const denied = await guard();
  if (denied) return denied;

  try {
    const body = await request.json();
    const fileName = String(body.fileName ?? "uzum-hisobot.xlsx");
    const rows = (Array.isArray(body.rows) ? body.rows : []) as ImportRow[];

    if (!rows.length) return badRequest("Import uchun qatorlar topilmadi");

    const hash =
      String(body.hash ?? "") ||
      crypto
        .createHash("sha256")
        .update(`${fileName}:${JSON.stringify(rows)}`)
        .digest("hex");

    const existingBatch = await prisma.importBatch.findUnique({ where: { hash } });
    if (existingBatch) {
      return NextResponse.json(
        {
          error:
            "Bu fayl avval import qilingan. Takroriy import bloklandi (dublikat oldini olish).",
        },
        { status: 409 }
      );
    }

    // SKU va shtrix-kod bo'yicha tovarlarni topish
    const skus = [...new Set(rows.map((r) => String(r.sku ?? "").trim()))].filter(
      Boolean
    );
    const products = await prisma.product.findMany({
      where: {
        OR: [{ sku: { in: skus } }, { barcode: { in: skus } }],
      },
    });
    const bySku = new Map<string, (typeof products)[number]>();
    for (const product of products) {
      bySku.set(product.sku, product);
      if (product.barcode) bySku.set(product.barcode, product);
    }

    // Buyurtma raqami bo'yicha guruhlash
    const groups = new Map<string, ImportRow[]>();
    rows.forEach((row, index) => {
      const orderId = String(row.orderId ?? "").trim();
      const key = orderId || `__row_${index}`;
      const list = groups.get(key) ?? [];
      list.push(row);
      groups.set(key, list);
    });

    let importedOrders = 0;
    let importedRows = 0;
    let skippedOrders = 0;
    const errors: string[] = [];

    for (const [key, groupRows] of groups) {
      const orderId = key.startsWith("__row_") ? "" : key;
      const externalId = orderId ? `uzum:${orderId}` : null;

      if (externalId) {
        const exists = await prisma.document.findUnique({
          where: { externalId },
          select: { id: true },
        });
        if (exists) {
          skippedOrders++;
          continue;
        }
      }

      const items: Array<{
        productId: string;
        qty: number;
        price: number;
        commission?: number;
        logistics?: number;
      }> = [];
      let date = new Date();

      for (const row of groupRows) {
        const sku = String(row.sku ?? "").trim();
        const product = bySku.get(sku);
        if (!product) {
          errors.push(`SKU "${sku}" katalogda topilmadi — qator o'tkazib yuborildi`);
          continue;
        }
        const qty = toNum(row.qty);
        if (qty <= 0) {
          errors.push(`"${sku}" uchun soni noto'g'ri (${row.qty ?? "bo'sh"})`);
          continue;
        }
        const price = toNum(row.price, product.salePrice);
        items.push({
          productId: product.id,
          qty,
          price,
          commission:
            row.commission !== undefined && row.commission !== ""
              ? toNum(row.commission)
              : undefined,
          logistics:
            row.logistics !== undefined && row.logistics !== ""
              ? toNum(row.logistics)
              : undefined,
        });
        if (row.date) date = parseDateInput(String(row.date));
      }

      if (!items.length) {
        skippedOrders++;
        continue;
      }

      try {
        await createDocument({
          type: "SALE",
          date,
          status: "COMPLETED",
          source: "EXCEL",
          externalId,
          comment: orderId
            ? `Uzum import — buyurtma ${orderId}`
            : `Uzum import — ${fileName}`,
          items,
        });
        importedOrders++;
        importedRows += items.length;
      } catch (error) {
        skippedOrders++;
        errors.push(
          `Buyurtma ${orderId || key}: ${
            error instanceof Error ? error.message : "xatolik"
          }`
        );
      }
    }

    if (importedOrders > 0) {
      await prisma.importBatch.create({
        data: {
          kind: "SALES",
          fileName,
          hash,
          rowsCount: importedRows,
        },
      });
    }

    return NextResponse.json({
      importedOrders,
      importedRows,
      skippedOrders,
      errors: errors.slice(0, 50),
      hash,
    });
  } catch (error) {
    return handleError(error);
  }
}
