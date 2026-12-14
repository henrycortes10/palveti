import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { maintenanceRecordUpdateSchema } from "@/lib/validations";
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
    const parsed = maintenanceRecordUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Datos inválidos" },
        { status: 400 }
      );
    }

    const existing = await prisma.maintenanceRecord.findUnique({
      where: { id },
      include: { equipment: true },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Registro de mantenimiento no encontrado." },
        { status: 404 }
      );
    }

    const nextStatus = parsed.data.status ?? existing.status;
    const completedDate =
      nextStatus === "COMPLETED"
        ? parsed.data.completedDate
          ? new Date(`${parsed.data.completedDate.slice(0, 10)}T12:00:00.000Z`)
          : existing.completedDate ?? new Date()
        : parsed.data.status
        ? null
        : existing.completedDate;

    let nextDueDate =
      parsed.data.nextDueDate !== undefined
        ? parsed.data.nextDueDate
          ? new Date(`${parsed.data.nextDueDate.slice(0, 10)}T12:00:00.000Z`)
          : null
        : existing.nextDueDate;

    if (
      !nextDueDate &&
      nextStatus === "COMPLETED" &&
      existing.equipment.maintenanceIntervalDays
    ) {
      const base = completedDate ?? new Date();
      nextDueDate = new Date(
        base.getTime() + existing.equipment.maintenanceIntervalDays * 86400000
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const rec = await tx.maintenanceRecord.update({
        where: { id },
        data: {
          type: parsed.data.type,
          status: nextStatus,
          scheduledDate: parsed.data.scheduledDate
            ? new Date(`${parsed.data.scheduledDate.slice(0, 10)}T12:00:00.000Z`)
            : undefined,
          completedDate,
          technician:
            parsed.data.technician !== undefined
              ? parsed.data.technician || null
              : undefined,
          cost: parsed.data.cost,
          description: parsed.data.description,
          findings:
            parsed.data.findings !== undefined
              ? parsed.data.findings || null
              : undefined,
          nextDueDate,
        },
      });

      if (nextStatus === "COMPLETED") {
        await tx.equipment.update({
          where: { id: existing.equipmentId },
          data: {
            lastMaintenanceAt: completedDate ?? new Date(),
            nextMaintenanceAt: nextDueDate ?? existing.equipment.nextMaintenanceAt,
            status: "OPERATIONAL",
          },
        });
      } else if (nextStatus === "IN_PROGRESS") {
        await tx.equipment.update({
          where: { id: existing.equipmentId },
          data: { status: "IN_MAINTENANCE" },
        });
      }

      return rec;
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "UPDATE",
      entity: "MaintenanceRecord",
      entityId: updated.id,
      summary: `Actualizó mantenimiento de ${existing.equipment.name} a estado ${updated.status}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ record: updated });
  } catch (error) {
    console.error("[PATCH /api/maintenance/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el mantenimiento." },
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
    const existing = await prisma.maintenanceRecord.findUnique({
      where: { id },
      include: { equipment: { select: { name: true } } },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Registro de mantenimiento no encontrado." },
        { status: 404 }
      );
    }

    await prisma.maintenanceRecord.delete({ where: { id } });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "DELETE",
      entity: "MaintenanceRecord",
      entityId: id,
      summary: `Eliminó registro de mantenimiento de ${existing.equipment.name}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[DELETE /api/maintenance/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo eliminar el registro." },
      { status: 500 }
    );
  }
}
