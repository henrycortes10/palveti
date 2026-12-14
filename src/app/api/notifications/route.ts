import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import {
  EQUIPMENT_STATUS_LABELS,
  formatDateCO,
  formatNumberCO,
  MAINTENANCE_TYPE_LABELS,
  PRODUCTION_STATUS_LABELS,
  TASK_CATEGORY_LABELS,
  toNumber,
  UNIT_LABELS,
} from "@/lib/format";
import { getStockAlertLevel } from "@/lib/bakery-math";

export interface NotificationItem {
  id: string;
  category: "INVENTORY" | "BAKING" | "TASK" | "MAINTENANCE" | "ORDER";
  severity: "CRITICAL" | "WARNING" | "INFO";
  title: string;
  message: string;
  href: string;
  date: string;
}

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59
  );
  const in3Days = new Date(startOfToday.getTime() + 3 * 86400000);
  const in7Days = new Date(startOfToday.getTime() + 7 * 86400000);

  const [ingredients, tasks, batches, equipment, maintenanceRecords, pendingOrders] =
    await Promise.all([
      prisma.ingredient.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
      }),
      prisma.calendarTask.findMany({
        where: {
          status: { in: ["PENDING", "IN_PROGRESS"] },
          dueDate: { lte: in3Days },
        },
        orderBy: { dueDate: "asc" },
        take: 25,
      }),
      prisma.productionBatch.findMany({
        where: {
          status: { in: ["DRAFT", "APPROVED", "IN_FERMENTATION", "BAKED"] },
          bakingDate: { lte: in3Days },
        },
        orderBy: { bakingDate: "asc" },
        take: 15,
      }),
      prisma.equipment.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
      }),
      prisma.maintenanceRecord.findMany({
        where: {
          status: { in: ["SCHEDULED", "IN_PROGRESS"] },
          scheduledDate: { lte: in7Days },
        },
        include: {
          equipment: { select: { name: true, code: true } },
        },
        orderBy: { scheduledDate: "asc" },
        take: 15,
      }),
      prisma.order.findMany({
        where: { status: "REGISTERED" },
        include: { customer: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

  const notifications: NotificationItem[] = [];

  // 1. Desabastecimiento de insumos
  for (const ing of ingredients) {
    const current = toNumber(ing.currentStock);
    const min = toNumber(ing.minStock);
    const level = getStockAlertLevel(current, min);
    if (level !== "OK") {
      notifications.push({
        id: `inv-${ing.id}`,
        category: "INVENTORY",
        severity: level === "OUT" ? "CRITICAL" : "WARNING",
        title:
          level === "OUT"
            ? `Insumo agotado: ${ing.name}`
            : `Stock bajo: ${ing.name}`,
        message: `Disponible: ${formatNumberCO(current, 2)} ${UNIT_LABELS[ing.unit]} (mínimo ${formatNumberCO(min, 2)} ${UNIT_LABELS[ing.unit]}).`,
        href: "/inventario",
        date: ing.updatedAt.toISOString(),
      });
    }
  }

  // 2. Tareas del calendario (aseos generales, compras, entregas, etc.)
  for (const task of tasks) {
    const isOverdue = task.dueDate < startOfToday;
    const isToday = task.dueDate >= startOfToday && task.dueDate <= endOfToday;
    const catLabel = TASK_CATEGORY_LABELS[task.category] ?? task.category;

    notifications.push({
      id: `task-${task.id}`,
      category: "TASK",
      severity:
        isOverdue || task.priority === "URGENT"
          ? "CRITICAL"
          : isToday || task.priority === "HIGH"
          ? "WARNING"
          : "INFO",
      title: isOverdue
        ? `Tarea vencida: ${task.title}`
        : isToday
        ? `Para hoy (${catLabel}): ${task.title}`
        : `Próxima tarea (${catLabel}): ${task.title}`,
      message: `${formatDateCO(task.dueDate)}${task.dueTime ? ` · ${task.dueTime}` : ""}${task.assignedTo ? ` · Resp: ${task.assignedTo}` : ""}`,
      href: "/calendario",
      date: task.dueDate.toISOString(),
    });
  }

  // 3. Horneos / Lotes de producción
  for (const batch of batches) {
    const isToday =
      batch.bakingDate >= startOfToday && batch.bakingDate <= endOfToday;
    const isOverdue = batch.bakingDate < startOfToday;

    notifications.push({
      id: `batch-${batch.id}`,
      category: "BAKING",
      severity:
        batch.status === "DRAFT" && (isToday || isOverdue)
          ? "WARNING"
          : isToday
          ? "WARNING"
          : "INFO",
      title: isToday
        ? `Horneo hoy: ${batch.name} (${batch.code})`
        : `Lote activo: ${batch.name} (${batch.code})`,
      message: `Fecha: ${formatDateCO(batch.bakingDate)} · Estado: ${PRODUCTION_STATUS_LABELS[batch.status] ?? batch.status}`,
      href: "/produccion",
      date: batch.bakingDate.toISOString(),
    });
  }

  // 4. Equipos y mantenimientos
  for (const eq of equipment) {
    if (eq.status === "OUT_OF_SERVICE" || eq.status === "IN_MAINTENANCE" || eq.status === "NEEDS_ATTENTION") {
      notifications.push({
        id: `eq-status-${eq.id}`,
        category: "MAINTENANCE",
        severity: eq.status === "OUT_OF_SERVICE" ? "CRITICAL" : "WARNING",
        title: `Equipo ${EQUIPMENT_STATUS_LABELS[eq.status]}: ${eq.name}`,
        message: `Código ${eq.code}${eq.location ? ` · Ubicación: ${eq.location}` : ""}`,
        href: "/mantenimiento",
        date: eq.updatedAt.toISOString(),
      });
    }

    if (eq.nextMaintenanceAt && eq.nextMaintenanceAt <= in7Days) {
      const overdue = eq.nextMaintenanceAt < startOfToday;
      notifications.push({
        id: `eq-due-${eq.id}`,
        category: "MAINTENANCE",
        severity: overdue ? "CRITICAL" : "WARNING",
        title: overdue
          ? `Mantenimiento vencido: ${eq.name}`
          : `Mantenimiento próximo: ${eq.name}`,
        message: `Fecha preventiva: ${formatDateCO(eq.nextMaintenanceAt)} (${eq.code})`,
        href: "/mantenimiento",
        date: eq.nextMaintenanceAt.toISOString(),
      });
    }
  }

  for (const rec of maintenanceRecords) {
    const overdue = rec.scheduledDate < startOfToday;
    notifications.push({
      id: `maint-${rec.id}`,
      category: "MAINTENANCE",
      severity: overdue ? "CRITICAL" : "WARNING",
      title: `${MAINTENANCE_TYPE_LABELS[rec.type] ?? rec.type}: ${rec.equipment.name}`,
      message: `${rec.description.slice(0, 90)} · ${formatDateCO(rec.scheduledDate)}`,
      href: "/mantenimiento",
      date: rec.scheduledDate.toISOString(),
    });
  }

  // 5. Pedidos registrados pendientes
  if (pendingOrders.length > 0) {
    notifications.push({
      id: `orders-pending-summary`,
      category: "ORDER",
      severity: "INFO",
      title: `${pendingOrders.length} ${pendingOrders.length === 1 ? "pedido registrado" : "pedidos registrados"} por gestionar`,
      message: `Último: ${pendingOrders[0]?.orderNumber} (${pendingOrders[0]?.customer.name})`,
      href: "/pedidos",
      date: pendingOrders[0]?.createdAt.toISOString() ?? now.toISOString(),
    });
  }

  const severityOrder: Record<NotificationItem["severity"], number> = {
    CRITICAL: 0,
    WARNING: 1,
    INFO: 2,
  };

  notifications.sort((a, b) => {
    const diff = severityOrder[a.severity] - severityOrder[b.severity];
    if (diff !== 0) return diff;
    return new Date(a.date).getTime() - new Date(b.date).getTime();
  });

  const criticalCount = notifications.filter((n) => n.severity === "CRITICAL").length;
  const warningCount = notifications.filter((n) => n.severity === "WARNING").length;

  return NextResponse.json({
    notifications,
    counts: {
      total: notifications.length,
      critical: criticalCount,
      warning: warningCount,
      info: notifications.length - criticalCount - warningCount,
    },
  });
}
