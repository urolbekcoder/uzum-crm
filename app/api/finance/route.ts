import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guard, handleError } from "@/lib/api";
import { createFinanceOperation } from "@/lib/services/finance";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await guard();
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");

    const operations = await prisma.financeOperation.findMany({
      where: type ? { type } : undefined,
      include: { counterparty: { select: { name: true } } },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 300,
    });

    return NextResponse.json({ operations });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  const denied = await guard();
  if (denied) return denied;

  try {
    const body = await request.json();
    const operation = await createFinanceOperation({
      type: String(body.type ?? ""),
      category: body.category ?? null,
      amount: Number(body.amount ?? 0),
      account: body.account,
      date: body.date,
      note: body.note ?? null,
      counterpartyId: body.counterpartyId ?? null,
    });

    return NextResponse.json({ operation }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
