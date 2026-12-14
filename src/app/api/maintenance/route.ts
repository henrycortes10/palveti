import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { maintenanceRecordCreateSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { MAINTENANCE_TYPE_LABELS, toNumber } from "@/lib/format";

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(request.url);
  const equipmentId = searchParams.get("equipmentId") || undefined;
  const status = searchParams.get("status") || undefined;

  const records = await prisma.maintenanceRecord.findMany({
    where: {
      equipmentId: equipmentId || undefined,
      status: status as never,
    },
    include: {
      equipment: {
        select: { id: true, code: true, name: true, location: true, status: true },
      },
    },
    orderBy: [{ scheduledDate: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({
    records: records.map((r) => ({
      ...r,
      cost: toNumber(r.cost),
      scheduledDate: r.scheduledDate.toISOString(),
      completedDate: r.completedDate?.toISOString() ?? null,
      nextDueDate: r.nextDueDate?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = maintenanceRecordCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Datos de mantenimiento inválidos" },
        { status: 400 }
      );
    }

    const eq = await prisma.equipment.findUnique({
      where: { id: parsed.data.equipmentId },
    });
    if (!eq) {
      return NextResponse.json({ error: "Equipo no encontrado." }, { status: 404 });
    }

    const scheduledDate = new Date(
      `${parsed.data.scheduledDate.slice(0, 10)}T12:00:00.000Z`
    );
    const completedDate =
      parsed.data.status === "COMPLETED"
        ? parsed.data.completedDate
          ? new Date(`${parsed.data.completedDate.slice(0, 10)}T12:00:00.000Z`)
          : new Date()
        : null;

    let nextDueDate = parsed.data.nextDueDate
      ? new Date(`${parsed.data.nextDueDate.slice(0, 10)}T12:00:00.000Z`)
      : null;

    if (
      !nextDueDate &&
      parsed.data.status === "COMPLETED" &&
      eq.maintenanceIntervalDays
    ) {
      const base = completedDate ?? scheduledDate;
      nextDueDate = new Date(
        base.getTime() + eq.maintenanceIntervalDays * 86400000
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const rec = await tx.maintenanceRecord.create({
        data: {
          equipmentId: eq.id,
          type: parsed.data.type,
          status: parsed.data.status,
          scheduledDate,
          completedDate,
          technician: parsed.data.technician || null,
          cost: parsed.data.cost,
          description: parsed.data.description,
          findings: parsed.data.findings || null,
          nextDueDate,
          createdById: auth.session.userId,
        },
      });

      // Actualizar fechas y estado del equipo automáticamente
      if (parsed.data.status === "COMPLETED") {
        await tx.equipment.update({
          where: { id: eq.id },
          data: {
            lastMaintenanceAt: completedDate ?? new Date(),
            nextMaintenanceAt: nextDueDate ?? eq.nextMaintenanceAt,
            status: "OPERATIONAL",
          },
        });
      } else if (parsed.data.status === "IN_PROGRESS") {
        await tx.equipment.update({
          where: { id: eq.id },
          data: { status: "IN_MAINTENANCE" },
        });
      } else if (parsed.data.status === "SCHEDULED" && !eq.nextMaintenanceAt) {
        await tx.equipment.update({
          where: { id: eq.id },
          data: { nextMaintenanceAt: scheduledDate },
        });
      }

      // Opcionalmente registrar gasto automático en Finanzas
      if (parsed.data.recordExpense && parsed.data.cost > 0) {
        const typeLabel =
          MAINTENANCE_TYPE_LABELS[parsed.data.type] ?? parsed.data.type;
        await tx.financialTransaction.create({
          data: {
            type: "EXPENSE",
            category: "EQUIPMENT",
            description: `Mantenimiento ${typeLabel} - ${eq.name} (${eq.code}): ${parsed.data.description.slice(0, 120)}`,
            amount: parsed.data.cost,
            transactionDate: completedDate ?? scheduledDate,
            supplierOrPayer: parsed.data.technician || null,
            createdById: auth.session.userId,
          },
        });
      }

      return rec;
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "CREATE",
      entity: "MaintenanceRecord",
      entityId: created.id,
      summary: `Registró mantenimiento ${created.type} para ${eq.name} (${eq.code})`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ record: created }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/maintenance]", error);
    return NextResponse.json(
      { error: "No se pudo registrar el mantenimiento." },
      { status: 500 }
    );
  }
}
