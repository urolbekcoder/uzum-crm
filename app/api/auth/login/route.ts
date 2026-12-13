import { NextResponse } from "next/server";
import {
  createSessionToken,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
} from "@/lib/auth";
import { authenticateUser, ensureDefaultAdmin } from "@/lib/services/users";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      username?: string;
      password?: string;
    };
    const username = String(body.username ?? "").trim();
    const password = String(body.password ?? "");

    if (!username || !password) {
      return NextResponse.json(
        { error: "Login va parolni kiriting." },
        { status: 400 }
      );
    }

    // Yangi bazada hech qanday foydalanuvchi bo'lmasa, standart admin yaratiladi
    await ensureDefaultAdmin();

    const user = await authenticateUser(username, password);
    if (!user) {
      return NextResponse.json(
        { error: "Login yoki parol noto'g'ri." },
        { status: 401 }
      );
    }

    const response = NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
      },
    });
    response.cookies.set({
      name: SESSION_COOKIE,
      value: createSessionToken({
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role as "ADMIN" | "USER",
      }),
      httpOnly: true,
      sameSite: "lax",
      secure:
        process.env.NODE_ENV === "production" ||
        process.env.COOKIE_SECURE === "true",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });
    return response;
  } catch (error) {
    console.error("[auth/login]", error);
    return NextResponse.json({ error: "So'rov noto'g'ri" }, { status: 400 });
  }
}
