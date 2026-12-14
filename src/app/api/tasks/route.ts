import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { calendarTaskCreateSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const status = searchParams.get("status") || undefined;

  const dateFilter =
    from || to
      ? {
          gte: from ? new Date(`${from}T00:00:00.000Z`) : undefined,
          lte: to ? new Date(`${to}T23:59:59.999Z`) : undefined,
        }
      : undefined;

  const [tasks, batches, maintenance] = await Promise.all([
    prisma.calendarTask.findMany({
      where: {
        dueDate: dateFilter,
        status: status as never,
      },
      orderBy: [{ dueDate: "asc" }, { dueTime: "asc" }, { createdAt: "desc" }],
    }),
    prisma.productionBatch.findMany({
      where: {
        status: { not: "CANCELLED" },
        bakingDate: dateFilter,
      },
      select: {
        id: true,
        code: true,
        name: true,
        bakingDate: true,
        status: true,
      },
      orderBy: { bakingDate: "asc" },
    }),
    prisma.maintenanceRecord.findMany({
      where: {
        status: { not: "CANCELLED" },
        scheduledDate: dateFilter,
      },
      include: {
        equipment: { select: { id: true, code: true, name: true } },
      },
      orderBy: { scheduledDate: "asc" },
    }),
  ]);

  return NextResponse.json({
    tasks: tasks.map((t) => ({
      ...t,
      dueDate: t.dueDate.toISOString(),
      completedAt: t.completedAt?.toISOString() ?? null,
      createdAt: t.createdAt.toISOString(),
    })),
    batches: batches.map((b) => ({
      ...b,
      bakingDate: b.bakingDate.toISOString(),
    })),
    maintenance: maintenance.map((m) => ({
      id: m.id,
      type: m.type,
      status: m.status,
      description: m.description,
      scheduledDate: m.scheduledDate.toISOString(),
      equipment: m.equipment,
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = calendarTaskCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Datos de tarea inválidos" },
        { status: 400 }
      );
    }

    const dueDate = new Date(`${parsed.data.dueDate.slice(0, 10)}T12:00:00.000Z`);

    const created = await prisma.calendarTask.create({
      data: {
        title: parsed.data.title,
        description: parsed.data.description || null,
        category: parsed.data.category,
        priority: parsed.data.priority,
        status: parsed.data.status,
        dueDate,
        dueTime: parsed.data.dueTime || null,
        assignedTo: parsed.data.assignedTo || null,
        completedAt: parsed.data.status === "COMPLETED" ? new Date() : null,
        createdById: auth.session.userId,
      },
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "CREATE",
      entity: "CalendarTask",
      entityId: created.id,
      summary: `Programó tarea "${created.title}" (${created.category}) para ${parsed.data.dueDate.slice(0, 10)}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json(
      {
        task: {
          ...created,
          dueDate: created.dueDate.toISOString(),
          completedAt: created.completedAt?.toISOString() ?? null,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/tasks]", error);
    return NextResponse.json(
      { error: "No se pudo crear la tarea." },
      { status: 500 }
    );
  }
}
