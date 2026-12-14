"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = "max-w-2xl",
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 p-4 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`app-card relative flex max-h-[90vh] w-full flex-col overflow-hidden shadow-atelier-lg ${maxWidth}`}
      >
        <div className="h-1 w-full bg-gradient-to-r from-terracotta-700 via-terracotta-500 to-amber-500" />
        <div className="flex items-start justify-between gap-4 border-b border-stone-200/80 px-6 py-4 dark:border-obsidian-border">
          <div>
            <h2 className="font-editorial text-xl font-bold text-stone-900 dark:text-stone-50">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="rounded-xl p-1.5 text-stone-500 transition hover:bg-stone-100 hover:text-stone-800 dark:text-stone-400 dark:hover:bg-obsidian-elevated dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
