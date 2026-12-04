import { NextResponse } from "next/server";
import { guard, handleError } from "@/lib/api";
import { syncOrders, syncStocks, testUzumConnection } from "@/lib/services/uzum";

export const dynamic = "force-dynamic";

/** Uzum Seller API bilan ishlash uchun tayyor endpoint shabloni */
export async function POST(request: Request) {
  const denied = await guard();
  if (denied) return denied;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      action?: string;
    };
    const action = body.action ?? "test";

    if (action === "test") {
      const data = await testUzumConnection();
      return NextResponse.json({
        ok: true,
        message: "Uzum API bilan ulanish muvaffaqiyatli.",
        data,
      });
    }

    if (action === "orders") {
      const result = await syncOrders();
      return NextResponse.json({ ok: true, ...result });
    }

    if (action === "stocks") {
      const result = await syncStocks();
      return NextResponse.json({ ok: true, ...result });
    }

    return NextResponse.json(
      { error: "Noma'lum amal. action: test | orders | stocks" },
      { status: 400 }
    );
  } catch (error) {
    // API xatolarini foydalanuvchiga tushunarli ko'rinishda qaytaramiz
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return handleError(error);
  }
}
