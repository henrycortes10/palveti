import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { equipmentUpdateSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = equipmentUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Datos inválidos" },
        { status: 400 }
      );
    }

    const existing = await prisma.equipment.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Equipo no encontrado." }, { status: 404 });
    }

    const nextCode = parsed.data.code ? parsed.data.code.toUpperCase() : undefined;
    if (nextCode && nextCode !== existing.code) {
      const taken = await prisma.equipment.findUnique({ where: { code: nextCode } });
      if (taken) {
        return NextResponse.json(
          { error: `El código ${nextCode} ya está en uso.` },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.equipment.update({
      where: { id },
      data: {
        code: nextCode,
        name: parsed.data.name,
        brand: parsed.data.brand !== undefined ? parsed.data.brand || null : undefined,
        model: parsed.data.model !== undefined ? parsed.data.model || null : undefined,
        serialNumber:
          parsed.data.serialNumber !== undefined
            ? parsed.data.serialNumber || null
            : undefined,
        location:
          parsed.data.location !== undefined ? parsed.data.location || null : undefined,
        purchaseDate:
          parsed.data.purchaseDate !== undefined
            ? parsed.data.purchaseDate
              ? new Date(`${parsed.data.purchaseDate.slice(0, 10)}T12:00:00.000Z`)
              : null
            : undefined,
        status: parsed.data.status,
        maintenanceIntervalDays: parsed.data.maintenanceIntervalDays,
        lastMaintenanceAt:
          parsed.data.lastMaintenanceAt !== undefined
            ? parsed.data.lastMaintenanceAt
              ? new Date(`${parsed.data.lastMaintenanceAt.slice(0, 10)}T12:00:00.000Z`)
              : null
            : undefined,
        nextMaintenanceAt:
          parsed.data.nextMaintenanceAt !== undefined
            ? parsed.data.nextMaintenanceAt
              ? new Date(`${parsed.data.nextMaintenanceAt.slice(0, 10)}T12:00:00.000Z`)
              : null
            : undefined,
        notes: parsed.data.notes !== undefined ? parsed.data.notes || null : undefined,
        isActive: parsed.data.isActive,
      },
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "UPDATE",
      entity: "Equipment",
      entityId: updated.id,
      summary: `Actualizó equipo ${updated.code} - ${updated.name} (Estado: ${updated.status})`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ equipment: updated });
  } catch (error) {
    console.error("[PATCH /api/equipment/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el equipo." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const eq = await prisma.equipment.findUnique({ where: { id } });
    if (!eq) {
      return NextResponse.json({ error: "Equipo no encontrado." }, { status: 404 });
    }

    await prisma.equipment.delete({ where: { id } });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "DELETE",
      entity: "Equipment",
      entityId: id,
      summary: `Eliminó equipo ${eq.code} - ${eq.name}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[DELETE /api/equipment/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo eliminar el equipo." },
      { status: 500 }
    );
  }
}
