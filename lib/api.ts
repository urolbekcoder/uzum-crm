import { NextResponse } from "next/server";
import { isAuthenticated } from "./auth";
import { StockError } from "./services/stock";
import { ValidationError } from "./services/documents";

/** API route uchun avtorizatsiya tekshiruvi */
export async function guard(): Promise<NextResponse | null> {
  if (!(await isAuthenticated())) {
    return NextResponse.json(
      { error: "Avtorizatsiya talab qilinadi. Iltimos, qayta kiring." },
      { status: 401 }
    );
  }
  return null;
}

/** Xatolarni foydalanuvchiga tushunarli ko'rinishda qaytarish */
export function handleError(error: unknown): NextResponse {
  console.error("[api]", error);
  if (error instanceof StockError || error instanceof ValidationError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  const message = error instanceof Error ? error.message : "Kutilmagan xatolik";
  if (message.includes("Unique constraint")) {
    return NextResponse.json(
      { error: "Bunday yozuv allaqachon mavjud (takrorlangan qiymat)." },
      { status: 400 }
    );
  }
  return NextResponse.json({ error: message }, { status: 500 });
}

export function badRequest(message: string): NextResponse {
  return NextResponse.json({ error: message }, { status: 400 });
}
