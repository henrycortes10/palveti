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

    if (
      id === auth.session.userId &&
      parsed.data.role !== undefined &&
      parsed.data.role !== "ADMIN"
    ) {
      return NextResponse.json(
        { error: "No puedes cambiar tu propio rol de administrador." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 }
      );
    }

    const updateData: {
      name?: string;
      email?: string;
      role?: "ADMIN" | "BAKER" | "VIEWER";
      isActive?: boolean;
      passwordHash?: string;
    } = {};

    if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
    if (parsed.data.email !== undefined) {
      const normalizedEmail = parsed.data.email.toLowerCase();
      if (normalizedEmail !== existing.email) {
        const emailTaken = await prisma.user.findUnique({
          where: { email: normalizedEmail },
        });
        if (emailTaken && emailTaken.id !== id) {
          return NextResponse.json(
            { error: "Ya existe otro usuario registrado con ese correo electrónico." },
            { status: 409 }
          );
        }
      }
      updateData.email = normalizedEmail;
    }
    if (parsed.data.role !== undefined) updateData.role = parsed.data.role;
    if (parsed.data.isActive !== undefined) updateData.isActive = parsed.data.isActive;
    const changedPassword = Boolean(
      parsed.data.password && parsed.data.password.length >= 8
    );
    if (changedPassword && parsed.data.password) {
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
      summary: `Actualizó usuario ${updated.name} (${updated.email}, Rol: ${updated.role}, Activo: ${updated.isActive ? "Sí" : "No"}${changedPassword ? ", Contraseña actualizada" : ""})`,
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
