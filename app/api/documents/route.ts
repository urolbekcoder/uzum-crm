import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guard, handleError } from "@/lib/api";
import { createDocument } from "@/lib/services/documents";
import { parseDateInput } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await guard();
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const documents = await prisma.document.findMany({
      where: {
        ...(type ? { type } : {}),
        ...(from || to
          ? {
              date: {
                ...(from ? { gte: parseDateInput(from) } : {}),
                ...(to ? { lte: parseDateInput(to) } : {}),
              },
            }
          : {}),
      },
      include: { items: { include: { product: true } } },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 500,
    });

    return NextResponse.json({ documents });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  const denied = await guard();
  if (denied) return denied;

  try {
    const body = await request.json();
    const document = await createDocument({
      type: body.type,
      date: body.date ? parseDateInput(body.date) : new Date(),
      comment: body.comment ?? null,
      status: body.status ?? null,
      channel: body.channel ?? null,
      warehouseFromId: body.warehouseFromId ?? null,
      warehouseToId: body.warehouseToId ?? null,
      counterpartyId: body.counterpartyId ?? null,
      parentId: body.parentId ?? null,
      externalId: body.externalId ?? null,
      source: body.source ?? "MANUAL",
      items: Array.isArray(body.items) ? body.items : [],
    });

    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
