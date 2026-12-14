import { format } from "date-fns";
import { es } from "date-fns/locale";

export function formatCOP(value: number | string | null | undefined): string {
  const num = typeof value === "string" ? Number(value) : (value ?? 0);
  const safe = Number.isFinite(num) ? num : 0;
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatCOPExact(value: number | string | null | undefined): string {
  const num = typeof value === "string" ? Number(value) : (value ?? 0);
  const safe = Number.isFinite(num) ? num : 0;
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatNumberCO(
  value: number | string | null | undefined,
  maxDecimals = 2
): string {
  const num = typeof value === "string" ? Number(value) : (value ?? 0);
  const safe = Number.isFinite(num) ? num : 0;
  return new Intl.NumberFormat("es-CO", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(safe);
}

export function formatDateCO(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const parsed = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "d 'de' MMM, yyyy", { locale: es });
}

export function formatDateTimeCO(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const parsed = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "d 'de' MMM yyyy, h:mm a", { locale: es });
}

export function toNumber(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (value && typeof value === "object" && "toNumber" in value) {
    const fn = (value as { toNumber: () => number }).toNumber;
    return fn();
  }
  return 0;
}

export const UNIT_LABELS: Record<string, string> = {
  GRAM: "g",
  KILOGRAM: "kg",
  MILLILITER: "ml",
  LITER: "L",
  UNIT: "und",
};

export const UNIT_FULL_LABELS: Record<string, string> = {
  GRAM: "Gramos (g)",
  KILOGRAM: "Kilogramos (kg)",
  MILLILITER: "Mililitros (ml)",
  LITER: "Litros (L)",
  UNIT: "Unidades (und)",
};

export const INGREDIENT_CATEGORY_LABELS: Record<string, string> = {
  FLOUR: "Harinas",
  WATER: "Agua / Líquidos",
  STARTER: "Masa Madre",
  SALT: "Sal",
  SEEDS_INCLUSIONS: "Semillas e Inclusiones",
  PACKAGING: "Empaques",
  OTHER: "Otros",
};

export const RECIPE_ROLE_LABELS: Record<string, string> = {
  BASE_FLOUR: "Harina Base (100%)",
  WATER: "Agua / Hidratación",
  STARTER: "Masa Madre",
  SALT: "Sal",
  INCLUSION: "Semillas / Inclusión",
  PACKAGING: "Empaque (por unidad)",
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  REGISTERED: "Registrado",
  PAID: "Pagado",
  IN_FERMENTATION: "En Fermentación",
  BAKED: "Horneado",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};

export const PRODUCTION_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Borrador",
  APPROVED: "Aprobado",
  IN_FERMENTATION: "En Fermentación",
  BAKED: "Horneado",
  COMPLETED: "Completado",
  CANCELLED: "Cancelado",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: "Efectivo",
  NEQUI: "Nequi",
  DAVIPLATA: "Daviplata",
  BANK_TRANSFER: "Transferencia Bancaria",
  CARD: "Tarjeta",
  OTHER: "Otro",
};

export const TRANSACTION_CATEGORY_LABELS: Record<string, string> = {
  BREAD_SALES: "Ventas de Pan",
  RAW_MATERIALS: "Materia Prima",
  PACKAGING: "Empaques",
  UTILITIES: "Servicios (Gas / Energía / Agua)",
  EQUIPMENT: "Equipos y Utensilios",
  DELIVERY: "Domicilios y Logística",
  MARKETING: "Publicidad y Redes",
  OTHER_INCOME: "Otros Ingresos",
  OTHER_EXPENSE: "Otros Gastos Operativos",
};

export const USER_ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrador",
  BAKER: "Panadero",
  VIEWER: "Consulta",
};

export const ORDER_CHANNEL_LABELS: Record<string, string> = {
  WHATSAPP: "WhatsApp",
  INSTAGRAM: "Instagram",
  PHONE: "Llamada Telefónica",
  IN_PERSON: "Presencial / Obrador",
  WEB: "Página Web",
  OTHER: "Otro",
};

export const TASK_CATEGORY_LABELS: Record<string, string> = {
  BAKING: "Horneo / Producción",
  CLEANING: "Aseo General",
  MAINTENANCE: "Mantenimiento",
  PURCHASE: "Compras e Insumos",
  DELIVERY: "Entregas / Domicilios",
  ADMIN: "Administrativo",
  OTHER: "Otro",
};

export const TASK_PRIORITY_LABELS: Record<string, string> = {
  LOW: "Baja",
  MEDIUM: "Media",
  HIGH: "Alta",
  URGENT: "Urgente",
};

export const TASK_STATUS_LABELS: Record<string, string> = {
  PENDING: "Pendiente",
  IN_PROGRESS: "En Progreso",
  COMPLETED: "Completada",
  CANCELLED: "Cancelada",
};

export const EQUIPMENT_STATUS_LABELS: Record<string, string> = {
  OPERATIONAL: "Operativo",
  NEEDS_ATTENTION: "Requiere Revisión",
  IN_MAINTENANCE: "En Mantenimiento",
  OUT_OF_SERVICE: "Fuera de Servicio",
};

export const MAINTENANCE_TYPE_LABELS: Record<string, string> = {
  PREVENTIVE: "Preventivo",
  CORRECTIVE: "Correctivo",
  CLEANING_CALIBRATION: "Limpieza / Calibración",
  INSPECTION: "Inspección",
};

export const MAINTENANCE_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "Programado",
  IN_PROGRESS: "En Proceso",
  COMPLETED: "Completado",
  CANCELLED: "Cancelado",
};
