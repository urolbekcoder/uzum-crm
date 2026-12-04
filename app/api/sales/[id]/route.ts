import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { guard, handleError } from "@/lib/api";
import { deleteDocument, updateSaleStatus } from "@/lib/services/documents";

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
    const document = await updateSaleStatus(id, String(body.status ?? ""));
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
