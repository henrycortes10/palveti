import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireApiAuth } from "@/lib/auth";
import { userUpdateSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = userUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Datos inválidos" },
        { status: 400 }
      );
    }

    if (id === auth.session.userId && parsed.data.isActive === false) {
      return NextResponse.json(
        { error: "No puedes desactivar tu propia cuenta de administrador." },
        { status: 400 }
      );
    }

    const updateData: {
      name?: string;
      role?: "ADMIN" | "BAKER" | "VIEWER";
      isActive?: boolean;
      passwordHash?: string;
    } = {};

    if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
    if (parsed.data.role !== undefined) updateData.role = parsed.data.role;
    if (parsed.data.isActive !== undefined) updateData.isActive = parsed.data.isActive;
    if (parsed.data.password && parsed.data.password.length >= 8) {
      updateData.passwordHash = await hashPassword(parsed.data.password);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "UPDATE",
      entity: "User",
      entityId: updated.id,
      summary: `Actualizó usuario ${updated.name} (Rol: ${updated.role}, Activo: ${updated.isActive ? "Sí" : "No"})`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("[PATCH /api/users/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el usuario." },
      { status: 500 }
    );
  }
}
