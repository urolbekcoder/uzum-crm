import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

// Bitta foydalanuvchi uchun oddiy sessiya: HMAC bilan imzolangan httpOnly cookie.
// Parol .env faylidagi APP_PASSWORD dan olinadi.

export const SESSION_COOKIE = "uzum_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 kun

function secret(): string {
  return process.env.AUTH_SECRET || "uzum-crm-dev-secret";
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function createSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ exp: Date.now() + SESSION_MAX_AGE * 1000 })
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token?: string | null): boolean {
  if (!token) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;

  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as {
      exp?: number;
    };
    return typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

export async function isAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

/** Server komponentlar uchun: kirilmagan bo'lsa /login ga yo'naltiradi */
export async function requireAuth(): Promise<void> {
  if (!(await isAuthenticated())) redirect("/login");
}

export function checkPassword(input: string): boolean {
  const expected = process.env.APP_PASSWORD || "uzum2026";
  const a = Buffer.from(String(input ?? ""));
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
