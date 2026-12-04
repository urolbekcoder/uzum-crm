import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, guard, handleError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await guard();
  if (denied) return denied;

  try {
    const warehouses = await prisma.warehouse.findMany({
      include: { stocks: { include: { product: true } } },
      orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    });

    return NextResponse.json({
      warehouses: warehouses.map((warehouse) => ({
        id: warehouse.id,
        name: warehouse.name,
        type: warehouse.type,
        address: warehouse.address,
        isDefault: warehouse.isDefault,
        qty: warehouse.stocks.reduce((sum, s) => sum + s.qty, 0),
        value: warehouse.stocks.reduce((sum, s) => sum + s.qty * s.avgCost, 0),
        productCount: warehouse.stocks.filter((s) => s.qty > 0).length,
      })),
    });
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
    if (!name) return badRequest("Ombor nomini kiriting");

    const type = ["PERSONAL", "FBO", "OTHER"].includes(String(body.type))
      ? String(body.type)
      : "OTHER";

    const warehouse = await prisma.warehouse.create({
      data: {
        name,
        type,
        address: String(body.address ?? "").trim() || null,
      },
    });

    return NextResponse.json({ warehouse }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
