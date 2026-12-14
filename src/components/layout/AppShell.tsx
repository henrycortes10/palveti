"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ChefHat,
  Calculator,
  Package,
  Flame,
  ShoppingBag,
  Users,
  Thermometer,
  BarChart3,
  Building2,
  ShieldCheck,
  Menu,
  X,
  LogOut,
  Wheat,
} from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { USER_ROLE_LABELS } from "@/lib/format";

export interface ShellUser {
  userId: string;
  name: string;
  email: string;
  role: "ADMIN" | "BAKER" | "VIEWER";
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  iconContainer: string;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Panel Principal",
    icon: LayoutDashboard,
    iconContainer: "bg-vinotinto-100 text-vinotinto-800 dark:bg-vinotinto-900/60 dark:text-rose-300",
  },
  {
    href: "/recetas",
    label: "Recetas y Calculadora",
    icon: ChefHat,
    iconContainer: "bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300",
  },
  {
    href: "/costos",
    label: "Costos y Precios",
    icon: Calculator,
    iconContainer: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300",
  },
  {
    href: "/inventario",
    label: "Inventario e Insumos",
    icon: Package,
    iconContainer: "bg-cyan-100 text-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-300",
  },
  {
    href: "/produccion",
    label: "Órdenes y Lotes",
    icon: Flame,
    iconContainer: "bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300",
  },
  {
    href: "/pedidos",
    label: "Pedidos (Preventa)",
    icon: ShoppingBag,
    iconContainer: "bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300",
  },
  {
    href: "/clientes",
    label: "Clientes",
    icon: Users,
    iconContainer: "bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300",
  },
  {
    href: "/bitacora",
    label: "Bitácora Fermentación",
    icon: Thermometer,
    iconContainer: "bg-pink-100 text-pink-700 dark:bg-pink-950/70 dark:text-pink-300",
  },
  {
    href: "/finanzas",
    label: "Reportes y Finanzas",
    icon: BarChart3,
    iconContainer: "bg-teal-100 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300",
  },
  {
    href: "/configuracion",
    label: "Datos de Empresa",
    icon: Building2,
    iconContainer: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300",
  },
  {
    href: "/usuarios",
    label: "Usuarios y Auditoría",
    icon: ShieldCheck,
    iconContainer: "bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300",
    adminOnly: true,
  },
];

export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.adminOnly || user.role === "ADMIN"
  );

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const renderSidebarLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
      {visibleItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-150 ${
              isActive
                ? "bg-gradient-to-r from-vinotinto-800 via-vinotinto-700 to-rose-700 text-white shadow-md shadow-vinotinto-900/20 dark:from-vinotinto-700 dark:via-rose-600 dark:to-cyber-pink dark:shadow-neon-wine"
                : "text-slate-700 hover:translate-x-0.5 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white"
            }`}
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${
                isActive ? "bg-white/20 text-white" : item.iconContainer
              }`}
            >
              <Icon className="h-5 w-5" />
            </span>
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      {/* Sidebar escritorio */}
      <aside className="no-print sticky top-0 hidden h-screen w-72 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-cyber-border dark:bg-cyber-surface lg:flex">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-5 dark:border-cyber-border">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-vinotinto-900 via-vinotinto-700 to-rose-600 text-white shadow-md dark:from-vinotinto-700 dark:to-cyber-pink dark:shadow-neon-wine">
            <Wheat className="h-6 w-6" />
          </div>
          <div>
            <p className="text-lg font-black tracking-tight text-vinotinto-900 dark:text-white">
              PALVETI
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-cyber-cyan/90">
              Panadería Masa Madre
            </p>
          </div>
        </div>

        {renderSidebarLinks()}

        <div className="border-t border-slate-200 p-4 dark:border-cyber-border">
          <div className="mb-3 rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-cyber-card">
            <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
              {user.name}
            </p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {USER_ROLE_LABELS[user.role] ?? user.role} · {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-cyber-border dark:bg-cyber-card dark:text-slate-200 dark:hover:border-rose-500/60 dark:hover:text-rose-300"
          >
            <LogOut className="h-4 w-4" />
            {loggingOut ? "Cerrando sesión..." : "Cerrar sesión"}
          </button>
        </div>
      </aside>

      {/* Drawer móvil */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 flex-col bg-white shadow-2xl dark:bg-cyber-surface">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-cyber-border">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-vinotinto-900 to-rose-700 text-white">
                  <Wheat className="h-5 w-5" />
                </div>
                <span className="text-base font-black text-vinotinto-900 dark:text-white">
                  PALVETI
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderSidebarLinks(() => setMobileOpen(false))}
            <div className="border-t border-slate-200 p-4 dark:border-cyber-border">
              <button
                type="button"
                onClick={handleLogout}
                className="btn-secondary w-full text-xs"
              >
                <LogOut className="h-4 w-4" />
                Cerrar sesión
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Contenido principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200/90 bg-white/85 px-4 py-3 backdrop-blur-md dark:border-cyber-border dark:bg-cyber-surface/85 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menú"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 lg:hidden dark:border-cyber-border dark:bg-cyber-card dark:text-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-vinotinto-800 dark:text-cyber-pink">
                PALVETI · Control Artesanal
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Colombia (COP $) · Masa Madre
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8 print:max-w-none print:p-0">
          {children}
        </main>
      </div>
    </div>
  );
}
