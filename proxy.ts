import { NextResponse, type NextRequest } from "next/server";

// Sessiya cookie mavjudligini tekshiruvchi yengil proxy (Next.js 16).
// To'liq imzo tekshiruvi server komponentlar/API route'larda amalga oshiriladi.
export function proxy(request: NextRequest) {
  const token = request.cookies.get("uzum_session")?.value;
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/login") || pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  if (pathname === "/api/health") {
    return NextResponse.next();
  }

  if (!token) {
    if (pathname.startsWith("/api")) {
      return NextResponse.json(
        { error: "Avtorizatsiya talab qilinadi" },
        { status: 401 }
      );
    }
    const url = new URL("/login", request.url);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp|css|js|woff2?)$).*)",
  ],
};
