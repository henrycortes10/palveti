import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { calendarTaskUpdateSchema } from "@/lib/validations";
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
    const parsed = calendarTaskUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Datos inválidos" },
        { status: 400 }
      );
    }

    const existing = await prisma.calendarTask.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Tarea no encontrada." }, { status: 404 });
    }

    const nextStatus = parsed.data.status;
    const updated = await prisma.calendarTask.update({
      where: { id },
      data: {
        title: parsed.data.title,
        description:
          parsed.data.description !== undefined
            ? parsed.data.description || null
            : undefined,
        category: parsed.data.category,
        priority: parsed.data.priority,
        status: nextStatus,
        dueDate: parsed.data.dueDate
          ? new Date(`${parsed.data.dueDate.slice(0, 10)}T12:00:00.000Z`)
          : undefined,
        dueTime:
          parsed.data.dueTime !== undefined
            ? parsed.data.dueTime || null
            : undefined,
        assignedTo:
          parsed.data.assignedTo !== undefined
            ? parsed.data.assignedTo || null
            : undefined,
        completedAt:
          nextStatus === "COMPLETED"
            ? new Date()
            : nextStatus
            ? null
            : undefined,
      },
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "UPDATE",
      entity: "CalendarTask",
      entityId: updated.id,
      summary: `Actualizó tarea "${updated.title}" (Estado: ${updated.status})`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({
      task: {
        ...updated,
        dueDate: updated.dueDate.toISOString(),
        completedAt: updated.completedAt?.toISOString() ?? null,
      },
    });
  } catch (error) {
    console.error("[PATCH /api/tasks/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo actualizar la tarea." },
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
    const task = await prisma.calendarTask.findUnique({ where: { id } });
    if (!task) {
      return NextResponse.json({ error: "Tarea no encontrada." }, { status: 404 });
    }

    await prisma.calendarTask.delete({ where: { id } });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "DELETE",
      entity: "CalendarTask",
      entityId: id,
      summary: `Eliminó tarea "${task.title}"`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[DELETE /api/tasks/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo eliminar la tarea." },
      { status: 500 }
    );
  }
}
