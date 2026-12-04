import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guard, handleError } from "@/lib/api";
import { deleteDocument } from "@/lib/services/documents";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await guard();
  if (denied) return denied;

  try {
    const { id } = await params;
    const document = await prisma.document.findUnique({
      where: { id },
      include: {
        items: { include: { product: true } },
        warehouseFrom: true,
        warehouseTo: true,
        counterparty: true,
      },
    });

    if (!document) {
      return NextResponse.json({ error: "Hujjat topilmadi" }, { status: 404 });
    }

    return NextResponse.json({ document });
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
    const result = await deleteDocument(id);
    return NextResponse.json(result);
  } catch (error) {
    return handleError(error);
  }
}
