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
      title={isDark ? "Cambiar a Claro Vinotinto" : "Cambiar a Oscuro Vinotinto"}
      className="inline-flex items-center gap-2 rounded-full border border-stone-300/90 bg-[#fffdfd] px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-sm transition hover:border-vinotinto-400 hover:bg-vinotinto-50/70 hover:text-vinotinto-900 dark:border-obsidian-border dark:bg-obsidian-card dark:text-rose-100 dark:hover:border-vinotinto-400 dark:hover:text-white"
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-vinotinto-50 dark:bg-obsidian-elevated">
        {isDark ? (
          <Sun className="h-3.5 w-3.5 text-rose-300" />
        ) : (
          <Moon className="h-3.5 w-3.5 text-vinotinto-800" />
        )}
      </span>
      {!compact && (
        <span className="hidden sm:inline">
          {isDark ? "Claro Vinotinto" : "Oscuro Vinotinto"}
        </span>
      )}
    </button>
  );
}
