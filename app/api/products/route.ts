import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, guard, handleError } from "@/lib/api";

export const dynamic = "force-dynamic";

function toInt(value: unknown, fallback = 0): number {
  const n = Math.round(Number(value ?? fallback));
  return Number.isFinite(n) ? n : fallback;
}

function toFloat(value: unknown, fallback = 0): number {
  const n = Number(value ?? fallback);
  return Number.isFinite(n) ? n : fallback;
}

export async function GET(request: Request) {
  const denied = await guard();
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim();

    const products = await prisma.product.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q } },
              { sku: { contains: q } },
              { barcode: { contains: q } },
            ],
          }
        : undefined,
      include: { category: true, stocks: true },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ products });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  const denied = await guard();
  if (denied) return denied;

  try {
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

    const product = await prisma.product.create({
      data: {
        name,
        sku,
        barcode: barcode || null,
        categoryId,
        imageUrl: String(body.imageUrl ?? "").trim() || null,
        unit: String(body.unit ?? "dona").trim() || "dona",
        salePrice: toInt(body.salePrice),
        minStock: toInt(body.minStock, 5),
        commissionPercent: Math.min(100, Math.max(0, toFloat(body.commissionPercent))),
        logisticsCost: toInt(body.logisticsCost),
        isActive: body.isActive !== false,
      },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
