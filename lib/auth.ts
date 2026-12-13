import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./db";
import type { UserRole } from "./constants";

// Ko'p foydalanuvchili sessiya: HMAC bilan imzolangan httpOnly cookie.
// Cookie ichida foydalanuvchi id'si saqlanadi; har so'rovda foydalanuvchi
// bazadan tekshiriladi (bloklangan/o'chirilgan foydalanuvchi kira olmaydi).

export const SESSION_COOKIE = "uzum_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 kun

export interface SessionUser {
  id: string;
  username: string;
  name: string;
  role: UserRole;
}

interface SessionPayload extends SessionUser {
  exp: number;
}

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (value && value.length >= 16) return value;

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET production muhitida majburiy va kamida 16 belgidan iborat bo'lishi kerak"
    );
  }

  return "uzum-crm-dev-secret";
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

/** Foydalanuvchi uchun imzolangan sessiya tokeni yaratish */
export function createSessionToken(user: SessionUser): string {
  const payload = Buffer.from(
    JSON.stringify({
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      exp: Date.now() + SESSION_MAX_AGE * 1000,
    })
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

/** Tokenni tekshirish va ichidagi foydalanuvchi ma'lumotini qaytarish */
export function verifySessionToken(token?: string | null): SessionUser | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;

  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString()
    ) as Partial<SessionPayload>;

    if (typeof data.exp !== "number" || data.exp <= Date.now()) return null;
    if (!data.id || !data.username || !data.name || !data.role) return null;

    return {
      id: data.id,
      username: data.username,
      name: data.name,
      role: data.role as UserRole,
    };
  } catch {
    return null;
  }
}

/**
 * Joriy sessiyani qaytarish. Foydalanuvchi bazada mavjud va faol bo'lishi shart,
 * shuning uchun bloklangan foydalanuvchi darhol tizimdan chiqariladi.
 */
export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const payload = verifySessionToken(store.get(SESSION_COOKIE)?.value);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.id },
    select: { id: true, username: true, name: true, role: true, isActive: true },
  });

  if (!user || !user.isActive) return null;

  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role as UserRole,
  };
}

export async function isAuthenticated(): Promise<boolean> {
  return (await getSession()) !== null;
}

/** Server komponentlar uchun: kirilmagan bo'lsa /login ga yo'naltiradi */
export async function requireAuth(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

/** Faqat administrator uchun sahifalar */
export async function requireAdmin(): Promise<SessionUser> {
  const session = await requireAuth();
  if (session.role !== "ADMIN") redirect("/dashboard");
  return session;
}
