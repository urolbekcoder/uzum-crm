import { NextResponse } from "next/server";
import { guard, handleError } from "@/lib/api";
import { getSettings, setSetting } from "@/lib/services/uzum";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await guard();
  if (denied) return denied;

  try {
    return NextResponse.json({ settings: await getSettings() });
  } catch (error) {
    return handleError(error);
  }
}

export async function PUT(request: Request) {
  const denied = await guard();
  if (denied) return denied;

  try {
    const body = await request.json();
    const allowed = ["shopName", "uzumApiToken", "uzumApiBase"];

    for (const key of allowed) {
      if (body[key] !== undefined) {
        await setSetting(key, String(body[key]).trim());
      }
    }

    return NextResponse.json({ ok: true, settings: await getSettings() });
  } catch (error) {
    return handleError(error);
  }
}
