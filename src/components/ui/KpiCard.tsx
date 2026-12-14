import type { LucideIcon } from "lucide-react";

type KpiVariant = "vinotinto" | "emerald" | "amber" | "cyan" | "violet" | "rose";

const GRADIENT_STYLES: Record<KpiVariant, string> = {
  vinotinto:
    "from-vinotinto-900 via-vinotinto-800 to-rose-700 shadow-vinotinto-900/25 dark:from-vinotinto-800 dark:via-rose-700 dark:to-cyber-pink",
  emerald:
    "from-emerald-700 via-emerald-600 to-teal-500 shadow-emerald-700/25 dark:from-emerald-600 dark:via-teal-500 dark:to-cyan-500",
  amber:
    "from-amber-600 via-orange-500 to-amber-500 shadow-amber-600/25 dark:from-amber-500 dark:via-orange-500 dark:to-rose-500",
  cyan:
    "from-sky-700 via-cyan-600 to-blue-600 shadow-sky-700/25 dark:from-cyan-600 dark:via-sky-500 dark:to-indigo-600",
  violet:
    "from-violet-700 via-purple-600 to-fuchsia-600 shadow-violet-700/25 dark:from-violet-600 dark:via-fuchsia-600 dark:to-pink-500",
  rose:
    "from-rose-700 via-red-600 to-orange-600 shadow-rose-700/25 dark:from-rose-600 dark:via-pink-600 dark:to-orange-500",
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
  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-white shadow-lg transition hover:-translate-y-0.5 ${GRADIENT_STYLES[variant]}`}
    >
      <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/15 blur-xl" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-white/85">
            {title}
          </p>
          <p className="mt-2 truncate text-2xl font-extrabold tracking-tight sm:text-3xl">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1.5 text-xs font-medium text-white/85">{subtitle}</p>
          )}
        </div>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>
    </div>
  );
}
