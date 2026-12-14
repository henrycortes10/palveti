"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Wheat } from "lucide-react";

interface SmartTableProps {
  children: React.ReactNode;
  minWidthClass?: string;
  emptyMessage?: string;
  isEmpty?: boolean;
}

/**
 * Tabla reutilizable PALVETI v2 con:
 * - Barra de scroll horizontal superior sincronizada + flechas ← / →
 * - Altura máxima max-h-[70vh]
 * - Encabezados fijos (sticky thead) en estilo editorial limpio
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
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-linen-200 text-terracotta-700 dark:bg-obsidian-elevated dark:text-obsidian-amber">
          <Wheat className="h-5 w-5" />
        </span>
        <p className="text-sm font-medium text-stone-500 dark:text-stone-400">
          {emptyMessage}
        </p>
      </div>
    );
  }

  return (
    <div className="app-card overflow-hidden">
      {/* Barra superior sincronizada con flechas ← / → */}
      <div className="no-print flex items-center gap-2 border-b border-stone-200/80 bg-linen-100/80 px-3 py-2 dark:border-obsidian-border dark:bg-obsidian-surface/90">
        <button
          type="button"
          onClick={() => scrollByAmount(-260)}
          aria-label="Desplazar tabla a la izquierda"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-stone-300/90 bg-white text-stone-600 transition hover:border-terracotta-500 hover:text-terracotta-700 dark:border-obsidian-border dark:bg-obsidian-card dark:text-stone-300 dark:hover:border-obsidian-amber dark:hover:text-obsidian-amber"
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
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-stone-300/90 bg-white text-stone-600 transition hover:border-terracotta-500 hover:text-terracotta-700 dark:border-obsidian-border dark:bg-obsidian-card dark:text-stone-300 dark:hover:border-obsidian-amber dark:hover:text-obsidian-amber"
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
          className={`w-full border-collapse text-left text-sm ${minWidthClass} [&_thead]:sticky [&_thead]:top-0 [&_thead]:z-10 [&_thead]:bg-linen-100/95 [&_thead]:text-[11px] [&_thead]:font-bold [&_thead]:uppercase [&_thead]:tracking-[0.08em] [&_thead]:text-stone-600 dark:[&_thead]:bg-[#1c1318] dark:[&_thead]:text-rose-100/80 [&_th]:border-b [&_th]:border-stone-200 [&_th]:px-4 [&_th]:py-3.5 dark:[&_th]:border-obsidian-border [&_td]:border-b [&_td]:border-stone-100/90 [&_td]:px-4 [&_td]:py-3.5 dark:[&_td]:border-obsidian-border/50 [&_tbody_tr:hover]:bg-vinotinto-50/50 dark:[&_tbody_tr:hover]:bg-vinotinto-700/15`}
        >
          {children}
        </table>
      </div>
    </div>
  );
}
