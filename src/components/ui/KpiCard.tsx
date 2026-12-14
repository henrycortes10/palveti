import type { LucideIcon } from "lucide-react";

type KpiVariant = "vinotinto" | "emerald" | "amber" | "cyan" | "violet" | "rose";

const ACCENT_STYLES: Record<
  KpiVariant,
  { bar: string; iconBg: string; iconText: string; badge: string }
> = {
  vinotinto: {
    bar: "bg-terracotta-600 dark:bg-obsidian-terracotta",
    iconBg: "bg-terracotta-100/90 dark:bg-terracotta-950/80",
    iconText: "text-terracotta-700 dark:text-terracotta-300",
    badge: "text-terracotta-800 dark:text-terracotta-300",
  },
  emerald: {
    bar: "bg-emerald-600 dark:bg-emerald-400",
    iconBg: "bg-emerald-100/80 dark:bg-emerald-950/70",
    iconText: "text-emerald-700 dark:text-emerald-300",
    badge: "text-emerald-800 dark:text-emerald-300",
  },
  amber: {
    bar: "bg-amber-500 dark:bg-obsidian-amber",
    iconBg: "bg-amber-100/80 dark:bg-amber-950/70",
    iconText: "text-amber-700 dark:text-amber-300",
    badge: "text-amber-800 dark:text-amber-300",
  },
  cyan: {
    bar: "bg-sky-600 dark:bg-sky-400",
    iconBg: "bg-sky-100/80 dark:bg-sky-950/70",
    iconText: "text-sky-700 dark:text-sky-300",
    badge: "text-sky-800 dark:text-sky-300",
  },
  violet: {
    bar: "bg-indigo-600 dark:bg-indigo-400",
    iconBg: "bg-indigo-100/80 dark:bg-indigo-950/70",
    iconText: "text-indigo-700 dark:text-indigo-300",
    badge: "text-indigo-800 dark:text-indigo-300",
  },
  rose: {
    bar: "bg-rose-600 dark:bg-rose-400",
    iconBg: "bg-rose-100/80 dark:bg-rose-950/70",
    iconText: "text-rose-700 dark:text-rose-300",
    badge: "text-rose-800 dark:text-rose-300",
  },
};

interface KpiCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  variant?: KpiVariant;
}

export function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = "vinotinto",
}: KpiCardProps) {
  const accent = ACCENT_STYLES[variant];

  return (
    <div className="app-card group relative overflow-hidden p-5 transition duration-200 hover:-translate-y-0.5 hover:border-stone-300 dark:hover:border-obsidian-amber/35">
      <div className={`absolute inset-x-0 top-0 h-1 ${accent.bar}`} />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-stone-500 dark:text-stone-400">
            {title}
          </p>
          <p className="font-editorial mt-2.5 truncate text-2xl font-bold tracking-tight text-stone-900 tabular-nums dark:text-stone-50 sm:text-[1.85rem]">
            {value}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${accent.iconBg} ${accent.iconText}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      {subtitle && (
        <div className="mt-3.5 border-t border-stone-200/70 pt-2.5 dark:border-obsidian-border/80">
          <p className={`truncate text-xs font-semibold ${accent.badge}`}>
            {subtitle}
          </p>
        </div>
      )}
    </div>
  );
}
