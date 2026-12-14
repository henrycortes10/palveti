"use client";

import { Moon, Sun, Sparkles } from "lucide-react";
import { useTheme } from "@/components/layout/ThemeProvider";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? "Cambiar a Modo Claro Vinotinto" : "Cambiar a Modo Oscuro Cyber-Neón"}
      className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-sm transition hover:border-vinotinto-700 hover:bg-vinotinto-50 dark:border-cyber-pink/40 dark:bg-cyber-card dark:text-slate-100 dark:shadow-neon-wine dark:hover:border-cyber-cyan"
    >
      {isDark ? (
        <>
          <Sun className="h-4 w-4 text-amber-400" />
          {!compact && <span>Claro Vinotinto</span>}
        </>
      ) : (
        <>
          <Moon className="h-4 w-4 text-vinotinto-800" />
          {!compact && (
            <span className="inline-flex items-center gap-1">
              Oscuro Neón
              <Sparkles className="h-3.5 w-3.5 text-vinotinto-600" />
            </span>
          )}
        </>
      )}
    </button>
  );
}
