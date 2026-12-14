"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface SmartTableProps {
  children: React.ReactNode;
  minWidthClass?: string;
  emptyMessage?: string;
  isEmpty?: boolean;
}

/**
 * Tabla reutilizable con:
 * - Barra de scroll horizontal superior sincronizada + flechas ← / →
 * - Altura máxima max-h-[70vh]
 * - Encabezados fijos (sticky thead)
 */
export function SmartTable({
  children,
  minWidthClass = "min-w-[820px]",
  emptyMessage = "No hay registros para mostrar.",
  isEmpty = false,
}: SmartTableProps) {
  const topScrollRef = useRef<HTMLDivElement>(null);
  const tableScrollRef = useRef<HTMLDivElement>(null);
  const [contentWidth, setContentWidth] = useState(1000);
  const syncingRef = useRef<"top" | "bottom" | null>(null);

  useEffect(() => {
    const tableEl = tableScrollRef.current;
    if (!tableEl) return;

    const updateWidth = () => {
      setContentWidth(tableEl.scrollWidth);
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(tableEl);
    return () => observer.disconnect();
  }, [children]);

  const handleTopScroll = () => {
    if (syncingRef.current === "bottom") {
      syncingRef.current = null;
      return;
    }
    if (topScrollRef.current && tableScrollRef.current) {
      syncingRef.current = "top";
      tableScrollRef.current.scrollLeft = topScrollRef.current.scrollLeft;
    }
  };

  const handleBottomScroll = () => {
    if (syncingRef.current === "top") {
      syncingRef.current = null;
      return;
    }
    if (topScrollRef.current && tableScrollRef.current) {
      syncingRef.current = "bottom";
      topScrollRef.current.scrollLeft = tableScrollRef.current.scrollLeft;
    }
  };

  const scrollByAmount = (delta: number) => {
    const el = tableScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: "smooth" });
  };

  if (isEmpty) {
    return (
      <div className="app-card flex flex-col items-center justify-center px-6 py-14 text-center">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          {emptyMessage}
        </p>
      </div>
    );
  }

  return (
    <div className="app-card overflow-hidden">
      {/* Barra superior sincronizada con flechas ← / → */}
      <div className="no-print flex items-center gap-2 border-b border-slate-200 bg-slate-50/90 px-3 py-2 dark:border-cyber-border dark:bg-cyber-surface/90">
        <button
          type="button"
          onClick={() => scrollByAmount(-260)}
          aria-label="Desplazar tabla a la izquierda"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition hover:border-vinotinto-700 hover:text-vinotinto-800 dark:border-cyber-border dark:bg-cyber-card dark:text-slate-200 dark:hover:border-cyber-cyan dark:hover:text-cyber-cyan"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div
          ref={topScrollRef}
          onScroll={handleTopScroll}
          className="h-3 flex-1 overflow-x-auto overflow-y-hidden"
        >
          <div style={{ width: contentWidth, height: 1 }} />
        </div>

        <button
          type="button"
          onClick={() => scrollByAmount(260)}
          aria-label="Desplazar tabla a la derecha"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition hover:border-vinotinto-700 hover:text-vinotinto-800 dark:border-cyber-border dark:bg-cyber-card dark:text-slate-200 dark:hover:border-cyber-cyan dark:hover:text-cyber-cyan"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Contenedor principal con max-h-[70vh] y sticky thead */}
      <div
        ref={tableScrollRef}
        onScroll={handleBottomScroll}
        className="max-h-[70vh] overflow-auto"
      >
        <table
          className={`w-full border-collapse text-left text-sm ${minWidthClass} [&_thead]:sticky [&_thead]:top-0 [&_thead]:z-10 [&_thead]:bg-slate-100 [&_thead]:text-xs [&_thead]:font-bold [&_thead]:uppercase [&_thead]:tracking-wider [&_thead]:text-slate-700 dark:[&_thead]:bg-[#141c31] dark:[&_thead]:text-slate-200 [&_th]:border-b [&_th]:border-slate-200 [&_th]:px-4 [&_th]:py-3.5 dark:[&_th]:border-cyber-border [&_td]:border-b [&_td]:border-slate-100 [&_td]:px-4 [&_td]:py-3.5 dark:[&_td]:border-slate-800/80 [&_tbody_tr:hover]:bg-vinotinto-50/40 dark:[&_tbody_tr:hover]:bg-cyber-pink/10`}
        >
          {children}
        </table>
      </div>
    </div>
  );
}
