import { NextResponse } from "next/server";
import { guardAdmin, handleError } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { deleteUser, updateUser } from "@/lib/services/users";

export const dynamic = "force-dynamic";

/** Foydalanuvchini tahrirlash: ism, parol, rol, faollik */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await guardAdmin();
  if (denied) return denied;

  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: "Avtorizatsiya talab qilinadi" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = (await request.json()) as {
      name?: string;
      password?: string;
      role?: string;
      isActive?: boolean;
    };

    const user = await updateUser(
      id,
      {
        name: body.name,
        password: body.password ? String(body.password) : undefined,
        role: body.role,
        isActive: body.isActive,
      },
      session.id
    );

    return NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        isActive: user.isActive,
        lastLoginAt: user.lastLoginAt,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}

/** Foydalanuvchini o'chirish */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await guardAdmin();
  if (denied) return denied;

  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: "Avtorizatsiya talab qilinadi" },
        { status: 401 }
      );
    }

    const { id } = await params;
    await deleteUser(id, session.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
