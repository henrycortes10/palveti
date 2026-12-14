"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/layout/ThemeProvider";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? "Cambiar a Trigo & Terracota (Claro)" : "Cambiar a Horno Nocturno (Oscuro)"}
      className="inline-flex items-center gap-2 rounded-full border border-stone-300/90 bg-[#fffdf9] px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-sm transition hover:border-terracotta-400 hover:bg-terracotta-50/70 hover:text-terracotta-900 dark:border-obsidian-border dark:bg-obsidian-card dark:text-stone-200 dark:hover:border-obsidian-amber/60 dark:hover:text-amber-300"
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-stone-100 dark:bg-obsidian-elevated">
        {isDark ? (
          <Sun className="h-3.5 w-3.5 text-amber-400" />
        ) : (
          <Moon className="h-3.5 w-3.5 text-terracotta-700" />
        )}
      </span>
      {!compact && (
        <span className="hidden sm:inline">
          {isDark ? "Modo Trigo" : "Horno Nocturno"}
        </span>
      )}
    </button>
  );
}
