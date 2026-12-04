import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, guard, handleError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await guard();
  if (denied) return denied;

  try {
    const counterparties = await prisma.counterparty.findMany({
      include: {
        documents: { where: { type: "INCOME" }, select: { totalAmount: true } },
        payments: {
          where: { type: "EXPENSE" },
          select: { amount: true },
        },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({
      counterparties: counterparties.map((row) => {
        const purchases = row.documents.reduce((s, d) => s + d.totalAmount, 0);
        const paid = row.payments.reduce((s, p) => s + p.amount, 0);
        return {
          id: row.id,
          name: row.name,
          phone: row.phone,
          note: row.note,
          isSupplier: row.isSupplier,
          purchases,
          paid,
          debt: purchases - paid,
          purchasesCount: row.documents.length,
        };
      }),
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
    if (!name) return badRequest("Kontragent nomini kiriting");

    const counterparty = await prisma.counterparty.create({
      data: {
        name,
        phone: String(body.phone ?? "").trim() || null,
        note: String(body.note ?? "").trim() || null,
        isSupplier: body.isSupplier !== false,
      },
    });

    return NextResponse.json({ counterparty }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
