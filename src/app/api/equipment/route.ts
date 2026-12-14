import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { equipmentCreateSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { toNumber } from "@/lib/format";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const equipment = await prisma.equipment.findMany({
    where: { isActive: true },
    orderBy: [{ name: "asc" }],
    include: {
      records: {
        orderBy: { scheduledDate: "desc" },
        take: 3,
      },
    },
  });

  return NextResponse.json({
    equipment: equipment.map((eq) => ({
      ...eq,
      purchaseDate: eq.purchaseDate?.toISOString() ?? null,
      lastMaintenanceAt: eq.lastMaintenanceAt?.toISOString() ?? null,
      nextMaintenanceAt: eq.nextMaintenanceAt?.toISOString() ?? null,
      createdAt: eq.createdAt.toISOString(),
      records: eq.records.map((r) => ({
        ...r,
        cost: toNumber(r.cost),
        scheduledDate: r.scheduledDate.toISOString(),
        completedDate: r.completedDate?.toISOString() ?? null,
        nextDueDate: r.nextDueDate?.toISOString() ?? null,
      })),
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = equipmentCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Datos del equipo inválidos" },
        { status: 400 }
      );
    }

    const code = parsed.data.code.toUpperCase();
    const exists = await prisma.equipment.findUnique({ where: { code } });
    if (exists) {
      return NextResponse.json(
        { error: `Ya existe un equipo con el código ${code}.` },
        { status: 409 }
      );
    }

    const lastAt = parsed.data.lastMaintenanceAt
      ? new Date(`${parsed.data.lastMaintenanceAt.slice(0, 10)}T12:00:00.000Z`)
      : null;

    let nextAt = parsed.data.nextMaintenanceAt
      ? new Date(`${parsed.data.nextMaintenanceAt.slice(0, 10)}T12:00:00.000Z`)
      : null;

    if (!nextAt && lastAt && parsed.data.maintenanceIntervalDays) {
      nextAt = new Date(
        lastAt.getTime() + parsed.data.maintenanceIntervalDays * 86400000
      );
    }

    const created = await prisma.equipment.create({
      data: {
        code,
        name: parsed.data.name,
        brand: parsed.data.brand || null,
        model: parsed.data.model || null,
        serialNumber: parsed.data.serialNumber || null,
        location: parsed.data.location || null,
        purchaseDate: parsed.data.purchaseDate
          ? new Date(`${parsed.data.purchaseDate.slice(0, 10)}T12:00:00.000Z`)
          : null,
        status: parsed.data.status,
        maintenanceIntervalDays: parsed.data.maintenanceIntervalDays ?? null,
        lastMaintenanceAt: lastAt,
        nextMaintenanceAt: nextAt,
        notes: parsed.data.notes || null,
        isActive: parsed.data.isActive ?? true,
      },
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "CREATE",
      entity: "Equipment",
      entityId: created.id,
      summary: `Registró equipo ${created.code} - ${created.name}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ equipment: created }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/equipment]", error);
    return NextResponse.json(
      { error: "No se pudo registrar el equipo." },
      { status: 500 }
    );
  }
}
