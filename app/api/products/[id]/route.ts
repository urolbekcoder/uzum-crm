import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, guard, handleError } from "@/lib/api";

export const dynamic = "force-dynamic";

function toInt(value: unknown, fallback = 0): number {
  const n = Math.round(Number(value ?? fallback));
  return Number.isFinite(n) ? n : fallback;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await guard();
  if (denied) return denied;

  try {
    const { id } = await params;
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const sku = String(body.sku ?? "").trim();
    if (!name) return badRequest("Tovar nomini kiriting");
    if (!sku) return badRequest("SKU (artikul) ni kiriting");

    let categoryId: string | null = null;
    const categoryName = String(body.categoryName ?? "").trim();
    if (categoryName) {
      const category = await prisma.category.upsert({
        where: { name: categoryName },
        create: { name: categoryName },
        update: {},
      });
      categoryId = category.id;
    }

    const barcode = String(body.barcode ?? "").trim();

    const product = await prisma.product.update({
      where: { id },
      data: {
        name,
        sku,
        barcode: barcode || null,
        categoryId,
        imageUrl: String(body.imageUrl ?? "").trim() || null,
        unit: String(body.unit ?? "dona").trim() || "dona",
        salePrice: toInt(body.salePrice),
        minStock: toInt(body.minStock, 5),
        commissionPercent: Math.min(
          100,
          Math.max(0, Number(body.commissionPercent ?? 0))
        ),
        logisticsCost: toInt(body.logisticsCost),
        isActive: body.isActive !== false,
      },
    });

    return NextResponse.json({ product });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await guard();
  if (denied) return denied;

  try {
    const { id } = await params;

    // Harakat tarixi mavjud bo'lsa — o'chirish o'rniga arxivlaymiz
    const itemsCount = await prisma.documentItem.count({ where: { productId: id } });
    if (itemsCount > 0) {
      await prisma.product.update({ where: { id }, data: { isActive: false } });
      return NextResponse.json({
        archived: true,
        message:
          "Tovar hujjatlarda ishtirok etgan. O'chirish o'rniga arxivlandi (sotuvda ko'rinmaydi).",
      });
    }

    await prisma.stock.deleteMany({ where: { productId: id } });
    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
