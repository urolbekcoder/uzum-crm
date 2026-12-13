import { NextResponse } from "next/server";
import { guardAdmin, handleError } from "@/lib/api";
import { createUser, listUsers } from "@/lib/services/users";

export const dynamic = "force-dynamic";

/** Foydalanuvchilar ro'yxati (faqat administrator) */
export async function GET() {
  const denied = await guardAdmin();
  if (denied) return denied;

  try {
    return NextResponse.json({ users: await listUsers() });
  } catch (error) {
    return handleError(error);
  }
}

/** Yangi foydalanuvchi yaratish (faqat administrator) */
export async function POST(request: Request) {
  const denied = await guardAdmin();
  if (denied) return denied;

  try {
    const body = await request.json();
    const user = await createUser({
      username: String(body.username ?? ""),
      name: String(body.name ?? ""),
      password: String(body.password ?? ""),
      role: body.role,
      isActive: body.isActive,
    });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          username: user.username,
          name: user.name,
          role: user.role,
          isActive: user.isActive,
          lastLoginAt: user.lastLoginAt,
          createdAt: user.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleError(error);
  }
}
