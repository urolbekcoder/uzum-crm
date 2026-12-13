import { prisma } from "../db";
import { hashPassword, verifyPassword } from "../password";
import { USER_ROLE_KEYS, type UserRole } from "../constants";
import { ValidationError } from "./documents";

/**
 * Foydalanuvchilar xizmati: autentifikatsiya, yaratish, tahrirlash,
 * bloklash va o'chirish. Parollar hech qachon ochiq saqlanmaydi.
 */

const USERNAME_PATTERN = /^[a-z0-9._-]{3,32}$/;

function normalizeUsername(value: string): string {
  return String(value ?? "").trim().toLowerCase();
}

function validateUsername(value: string): string {
  const username = normalizeUsername(value);
  if (!USERNAME_PATTERN.test(username)) {
    throw new ValidationError(
      "Login 3–32 belgidan iborat bo'lishi va faqat lotin harflari, raqamlar, nuqta, tire yoki pastki chiziqdan tashkil topishi kerak"
    );
  }
  return username;
}

function validatePassword(value: string): string {
  const password = String(value ?? "");
  if (password.length < 8) {
    throw new ValidationError("Parol kamida 8 belgidan iborat bo'lishi kerak");
  }
  return password;
}

function validateRole(value: string): UserRole {
  if (!USER_ROLE_KEYS.includes(value as UserRole)) {
    throw new ValidationError("Foydalanuvchi roli noto'g'ri");
  }
  return value as UserRole;
}

/** Birinchi ishga tushirishda standart administrator yaratish */
export async function ensureDefaultAdmin() {
  const count = await prisma.user.count();
  if (count > 0) return null;

  if (process.env.NODE_ENV === "production" && !process.env.ADMIN_PASSWORD) {
    throw new Error(
      "Administrator yaratish uchun ADMIN_PASSWORD muhit o'zgaruvchisini belgilang"
    );
  }

  const rawUsername = process.env.ADMIN_USERNAME || "admin";
  const username = USERNAME_PATTERN.test(normalizeUsername(rawUsername))
    ? normalizeUsername(rawUsername)
    : "admin";
  const password =
    process.env.ADMIN_PASSWORD || process.env.APP_PASSWORD || "uzum2026";

  return prisma.user.create({
    data: {
      username,
      name: "Administrator",
      passwordHash: hashPassword(password),
      role: "ADMIN",
      isActive: true,
    },
  });
}

/** Login va parol bo'yicha tekshirish. Muvaffaqiyatli bo'lsa lastLoginAt yangilanadi. */
export async function authenticateUser(username: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { username: normalizeUsername(username) },
  });

  if (!user || !user.isActive) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;

  return prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });
}

export async function listUsers() {
  return prisma.user.findMany({
    select: {
      id: true,
      username: true,
      name: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
    },
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });
}

export interface CreateUserInput {
  username: string;
  name: string;
  password: string;
  role?: string;
  isActive?: boolean;
}

export async function createUser(input: CreateUserInput) {
  const name = String(input.name ?? "").trim();
  if (!name) throw new ValidationError("Foydalanuvchi ismini kiriting");

  const username = validateUsername(input.username);
  const password = validatePassword(input.password);
  const role = validateRole(input.role || "USER");

  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) throw new ValidationError("Bu login allaqachon band");

  return prisma.user.create({
    data: {
      username,
      name,
      passwordHash: hashPassword(password),
      role,
      isActive: input.isActive !== false,
    },
  });
}

export interface UpdateUserInput {
  name?: string;
  password?: string;
  role?: string;
  isActive?: boolean;
}

export async function updateUser(
  id: string,
  input: UpdateUserInput,
  actorId: string
) {
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) throw new ValidationError("Foydalanuvchi topilmadi");

  const nextRole =
    input.role !== undefined ? validateRole(input.role) : (target.role as UserRole);
  const nextActive =
    input.isActive !== undefined ? Boolean(input.isActive) : target.isActive;

  if (id === actorId && nextRole !== "ADMIN") {
    throw new ValidationError("O'z rolingizni administratordan o'zgartira olmaysiz");
  }
  if (id === actorId && !nextActive) {
    throw new ValidationError("O'z akkauntingizni bloklay olmaysiz");
  }

  // Tizimda kamida bitta faol administrator qolishi shart
  if (target.role === "ADMIN" && (nextRole !== "ADMIN" || !nextActive)) {
    const otherAdmins = await prisma.user.count({
      where: { role: "ADMIN", isActive: true, id: { not: id } },
    });
    if (otherAdmins === 0) {
      throw new ValidationError(
        "Tizimda kamida bitta faol administrator qolishi kerak"
      );
    }
  }

  const data: {
    name?: string;
    role?: string;
    isActive?: boolean;
    passwordHash?: string;
  } = { role: nextRole, isActive: nextActive };

  if (input.name !== undefined) {
    const name = String(input.name).trim();
    if (!name) throw new ValidationError("Foydalanuvchi ismini kiriting");
    data.name = name;
  }

  if (input.password) {
    data.passwordHash = hashPassword(validatePassword(input.password));
  }

  return prisma.user.update({ where: { id }, data });
}

export async function deleteUser(id: string, actorId: string) {
  if (id === actorId) {
    throw new ValidationError("O'z akkauntingizni o'chira olmaysiz");
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) throw new ValidationError("Foydalanuvchi topilmadi");

  if (target.role === "ADMIN") {
    const otherAdmins = await prisma.user.count({
      where: { role: "ADMIN", isActive: true, id: { not: id } },
    });
    if (otherAdmins === 0) {
      throw new ValidationError(
        "Tizimda kamida bitta faol administrator qolishi kerak"
      );
    }
  }

  await prisma.user.delete({ where: { id } });
  return { ok: true };
}
