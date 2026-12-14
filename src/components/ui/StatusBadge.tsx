const BADGE_STYLES: Record<string, { pill: string; dot: string }> = {
  // Estados de pedido
  REGISTERED: {
    pill: "bg-stone-100 text-stone-700 border-stone-300/80 dark:bg-stone-800/80 dark:text-stone-200 dark:border-stone-700",
    dot: "bg-stone-500 dark:bg-stone-400",
  },
  PAID: {
    pill: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700/60",
    dot: "bg-emerald-500",
  },
  IN_FERMENTATION: {
    pill: "bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700/60",
    dot: "bg-amber-500",
  },
  BAKED: {
    pill: "bg-orange-50 text-orange-900 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-700/60",
    dot: "bg-orange-500",
  },
  DELIVERED: {
    pill: "bg-sky-50 text-sky-900 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-700/60",
    dot: "bg-sky-500",
  },
  CANCELLED: {
    pill: "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-700/60",
    dot: "bg-rose-500",
  },

  // Estados de producción
  DRAFT: {
    pill: "bg-stone-100 text-stone-700 border-stone-300/80 dark:bg-stone-800/80 dark:text-stone-200 dark:border-stone-700",
    dot: "bg-stone-500",
  },
  APPROVED: {
    pill: "bg-terracotta-50 text-terracotta-800 border-terracotta-200 dark:bg-terracotta-950/70 dark:text-terracotta-300 dark:border-terracotta-700/60",
    dot: "bg-terracotta-600 dark:bg-obsidian-amber",
  },
  COMPLETED: {
    pill: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700/60",
    dot: "bg-emerald-500",
  },

  // Alertas de stock
  OK: {
    pill: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700/60",
    dot: "bg-emerald-500",
  },
  LOW: {
    pill: "bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700/60",
    dot: "bg-amber-500",
  },
  OUT: {
    pill: "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-700/60",
    dot: "bg-rose-500",
  },

  // Finanzas
  INCOME: {
    pill: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700/60",
    dot: "bg-emerald-500",
  },
  EXPENSE: {
    pill: "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-700/60",
    dot: "bg-rose-500",
  },
};

export function StatusBadge({
  code,
  label,
}: {
  code: string;
  label: string;
}) {
  const style = BADGE_STYLES[code] ?? {
    pill: "bg-stone-100 text-stone-700 border-stone-300/80 dark:bg-stone-800/80 dark:text-stone-200 dark:border-stone-700",
    dot: "bg-stone-500",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${style.pill}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} />
      {label}
    </span>
  );
}
