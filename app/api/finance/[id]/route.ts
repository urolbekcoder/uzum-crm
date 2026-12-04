import { NextResponse } from "next/server";
import { guard, handleError } from "@/lib/api";
import { deleteFinanceOperation } from "@/lib/services/finance";

export const dynamic = "force-dynamic";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await guard();
  if (denied) return denied;

  try {
    const { id } = await params;
    const result = await deleteFinanceOperation(id);
    return NextResponse.json(result);
  } catch (error) {
    return handleError(error);
  }
}
