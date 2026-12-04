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
    if (!name) return badRequest("Kontragent nomini kiriting");

    const counterparty = await prisma.counterparty.update({
      where: { id },
      data: {
        name,
        phone: String(body.phone ?? "").trim() || null,
        note: String(body.note ?? "").trim() || null,
        isSupplier: body.isSupplier !== false,
      },
    });

    return NextResponse.json({ counterparty });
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
    const [docs, payments] = await Promise.all([
      prisma.document.count({ where: { counterpartyId: id } }),
      prisma.financeOperation.count({ where: { counterpartyId: id } }),
    ]);

    if (docs > 0 || payments > 0) {
      return badRequest(
        "Kontragent bilan bog'liq hujjat yoki to'lovlar mavjud. O'chirish mumkin emas."
      );
    }

    await prisma.counterparty.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
