import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, guard, handleError } from "@/lib/api";

export const dynamic = "force-dynamic";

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
    if (!name) return badRequest("Ombor nomini kiriting");

    const warehouse = await prisma.warehouse.update({
      where: { id },
      data: {
        name,
        type: ["PERSONAL", "FBO", "OTHER"].includes(String(body.type))
          ? String(body.type)
          : "OTHER",
        address: String(body.address ?? "").trim() || null,
      },
    });

    return NextResponse.json({ warehouse });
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
    const [movements, docs] = await Promise.all([
      prisma.stockMovement.count({ where: { warehouseId: id } }),
      prisma.document.count({
        where: { OR: [{ warehouseFromId: id }, { warehouseToId: id }] },
      }),
    ]);

    if (movements > 0 || docs > 0) {
      return badRequest(
        "Omborda harakatlar mavjud. O'chirish uchun avval hujjatlarni o'chiring."
      );
    }

    await prisma.stock.deleteMany({ where: { warehouseId: id } });
    await prisma.warehouse.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
