import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, guard, handleError } from "@/lib/api";

export const dynamic = "force-dynamic";

interface ImportRow {
  name?: unknown;
  sku?: unknown;
  barcode?: unknown;
  category?: unknown;
  unit?: unknown;
  salePrice?: unknown;
  minStock?: unknown;
  commissionPercent?: unknown;
  logisticsCost?: unknown;
}

function num(value: unknown, fallback = 0): number {
  const n = Math.round(Number(String(value ?? "").replace(/\s/g, "").replace(",", ".")));
  return Number.isFinite(n) ? n : fallback;
}

/** Excel'dan tovarlarni import qilish (SKU bo'yicha upsert) */
export async function POST(request: Request) {
  const denied = await guard();
  if (denied) return denied;

  try {
    const body = (await request.json()) as { rows?: ImportRow[] };
    if (!Array.isArray(body.rows) || !body.rows.length) {
      return badRequest("Import uchun qatorlar topilmadi");
    }

    let created = 0;
    let updated = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const row of body.rows) {
      const name = String(row.name ?? "").trim();
      const sku = String(row.sku ?? "").trim();
      if (!name || !sku) {
        skipped++;
        continue;
      }

      try {
        let categoryId: string | null = null;
        const categoryName = String(row.category ?? "").trim();
        if (categoryName) {
          const category = await prisma.category.upsert({
            where: { name: categoryName },
            create: { name: categoryName },
            update: {},
          });
          categoryId = category.id;
        }

        const barcode = String(row.barcode ?? "").trim();
        const data = {
          name,
          barcode: barcode || null,
          categoryId,
          unit: String(row.unit ?? "dona").trim() || "dona",
          salePrice: num(row.salePrice),
          minStock: num(row.minStock, 5),
          commissionPercent: Math.min(
            100,
            Math.max(0, Number(row.commissionPercent ?? 0) || 0)
          ),
          logisticsCost: num(row.logisticsCost),
        };

        const existing = await prisma.product.findUnique({ where: { sku } });
        if (existing) {
          await prisma.product.update({ where: { sku }, data });
          updated++;
        } else {
          await prisma.product.create({ data: { ...data, sku } });
          created++;
        }
      } catch (error) {
        skipped++;
        errors.push(
          `"${sku}": ${error instanceof Error ? error.message : "xatolik"}`
        );
      }
    }

    return NextResponse.json({ created, updated, skipped, errors });
  } catch (error) {
    return handleError(error);
  }
}
