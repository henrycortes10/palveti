"use client";

import React, { useEffect, useMemo, useState } from "react";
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
  Search,
  CornerDownLeft,
} from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { USER_ROLE_LABELS } from "@/lib/format";

export interface ShellUser {
  userId: string;
  name: string;
  email: string;
  role: "ADMIN" | "BAKER" | "VIEWER";
}

type NavGroup = "Obrador" | "Comercial" | "Control";

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  description: string;
  group: NavGroup;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Panel Principal",
    shortLabel: "Panel",
    description: "Resumen diario del obrador, ventas y alertas",
    group: "Obrador",
    icon: LayoutDashboard,
  },
  {
    href: "/recetas",
    label: "Recetas y Calculadora",
    shortLabel: "Recetas",
    description: "Porcentaje panadero, escalado y Modo Cocina",
    group: "Obrador",
    icon: ChefHat,
  },
  {
    href: "/produccion",
    label: "Órdenes y Lotes",
    shortLabel: "Producción",
    description: "Planificación de horneado y descuento de insumos",
    group: "Obrador",
    icon: Flame,
  },
  {
    href: "/bitacora",
    label: "Bitácora Fermentación",
    shortLabel: "Bitácora",
    description: "Temperaturas, pliegues, retardo en frío y calidad",
    group: "Obrador",
    icon: Thermometer,
  },
  {
    href: "/pedidos",
    label: "Pedidos (Preventa)",
    shortLabel: "Pedidos",
    description: "Preventas por fecha de horneado y estado de pago",
    group: "Comercial",
    icon: ShoppingBag,
  },
  {
    href: "/clientes",
    label: "Clientes",
    shortLabel: "Clientes",
    description: "Directorio, preferencias de pan y datos DIAN",
    group: "Comercial",
    icon: Users,
  },
  {
    href: "/costos",
    label: "Costos y Precios",
    shortLabel: "Costos",
    description: "Simulador de márgenes y precios por hogaza",
    group: "Comercial",
    icon: Calculator,
  },
  {
    href: "/inventario",
    label: "Inventario e Insumos",
    shortLabel: "Inventario",
    description: "Stock de harinas, insumos, compras y mermas",
    group: "Control",
    icon: Package,
  },
  {
    href: "/finanzas",
    label: "Reportes y Finanzas",
    shortLabel: "Finanzas",
    description: "Ingresos, egresos, flujo de caja y exportación Excel",
    group: "Control",
    icon: BarChart3,
  },
  {
    href: "/configuracion",
    label: "Datos de Empresa",
    shortLabel: "Empresa",
    description: "RUT/NIT, logo, pie de PDF y parámetros base",
    group: "Control",
    icon: Building2,
  },
  {
    href: "/usuarios",
    label: "Usuarios y Auditoría",
    shortLabel: "Usuarios",
    description: "Cuentas RBAC, permisos y registro AuditLog",
    group: "Control",
    icon: ShieldCheck,
    adminOnly: true,
  },
];

const GROUPS: NavGroup[] = ["Obrador", "Comercial", "Control"];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PV";
  if (parts.length === 1) return (parts[0]?.slice(0, 2) ?? "PV").toUpperCase();
  return `${parts[0]?.[0] ?? ""}${parts[parts.length - 1]?.[0] ?? ""}`.toUpperCase();
}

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
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);

  const visibleItems = useMemo(
    () => NAV_ITEMS.filter((item) => !item.adminOnly || user.role === "ADMIN"),
    [user.role]
  );

  const currentItem = useMemo(
    () =>
      visibleItems.find((item) =>
        item.href === "/"
          ? pathname === "/"
          : pathname === item.href || pathname.startsWith(`${item.href}/`)
      ) ?? visibleItems[0],
    [visibleItems, pathname]
  );

  const filteredCommandItems = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    if (!q) return visibleItems;
    return visibleItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.shortLabel.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [commandQuery, visibleItems]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [commandQuery, commandOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCommandOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleCommandNavigate = (href: string) => {
    setCommandOpen(false);
    setCommandQuery("");
    router.push(href);
  };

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

  return (
    <div className="flex min-h-screen flex-col">
      {/* Cabecera superior unificada PALVETI v2 */}
      <header className="no-print sticky top-0 z-40 border-b border-stone-200/90 bg-[#fffdf9]/90 backdrop-blur-md dark:border-obsidian-border dark:bg-obsidian-surface/90">
        {/* Fila 1: Marca, Buscador Rápido Ctrl+K, Tema y Usuario */}
        <div className="mx-auto flex w-full max-w-[1520px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir navegación"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-300/90 bg-white text-stone-700 transition hover:border-terracotta-500 hover:text-terracotta-700 lg:hidden dark:border-obsidian-border dark:bg-obsidian-card dark:text-stone-200"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link href="/" className="group flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-terracotta-700 via-terracotta-600 to-amber-600 text-white shadow-sm transition-transform group-hover:scale-105">
                <Wheat className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-2">
                  <span className="font-editorial text-xl font-bold tracking-tight text-stone-900 dark:text-stone-50">
                    PALVETI
                  </span>
                  <span className="hidden rounded-full border border-terracotta-200 bg-terracotta-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-terracotta-800 sm:inline-flex dark:border-obsidian-amber/30 dark:bg-obsidian-amber/10 dark:text-obsidian-amber">
                    Atelier
                  </span>
                </div>
                <p className="hidden text-[11px] font-medium text-stone-500 sm:block dark:text-stone-400">
                  {currentItem?.group ?? "Obrador"} · {currentItem?.label ?? "Panel Principal"}
                </p>
              </div>
            </Link>
          </div>

          {/* Buscador / Paleta de comandos */}
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="hidden w-full max-w-xs items-center justify-between gap-3 rounded-full border border-stone-300/80 bg-linen-100/80 px-4 py-2 text-xs font-medium text-stone-500 transition hover:border-terracotta-400 hover:bg-white hover:text-stone-800 md:flex dark:border-obsidian-border dark:bg-obsidian-card dark:text-stone-400 dark:hover:border-obsidian-amber/50 dark:hover:text-stone-200"
          >
            <span className="inline-flex items-center gap-2">
              <Search className="h-3.5 w-3.5 text-terracotta-600 dark:text-obsidian-amber" />
              Ir rápido a un módulo...
            </span>
            <kbd className="rounded-md border border-stone-300/90 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-stone-500 dark:border-obsidian-border dark:bg-obsidian-surface dark:text-stone-400">
              Ctrl K
            </kbd>
          </button>

          {/* Controles derechos */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Buscar módulo"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-300/90 bg-white text-stone-600 md:hidden dark:border-obsidian-border dark:bg-obsidian-card dark:text-stone-300"
            >
              <Search className="h-4 w-4" />
            </button>

            <ThemeToggle />

            <div className="hidden items-center gap-2.5 rounded-full border border-stone-200/90 bg-linen-100/80 py-1 pl-1.5 pr-3 sm:flex dark:border-obsidian-border dark:bg-obsidian-card">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-terracotta-700 text-[11px] font-bold text-white dark:bg-obsidian-amber dark:text-stone-950">
                {getInitials(user.name)}
              </span>
              <div className="max-w-[140px] leading-tight">
                <p className="truncate text-xs font-bold text-stone-900 dark:text-stone-100">
                  {user.name}
                </p>
                <p className="truncate text-[10px] font-semibold text-stone-500 dark:text-stone-400">
                  {USER_ROLE_LABELS[user.role] ?? user.role}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-stone-300/90 bg-white px-3 text-xs font-semibold text-stone-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-obsidian-border dark:bg-obsidian-card dark:text-stone-200 dark:hover:border-rose-500/60 dark:hover:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">
                {loggingOut ? "Saliendo..." : "Salir"}
              </span>
            </button>
          </div>
        </div>

        {/* Fila 2 (Escritorio): Cinta horizontal agrupada por áreas del negocio */}
        <nav
          aria-label="Navegación principal"
          className="hidden border-t border-stone-200/70 bg-linen-100/55 lg:block dark:border-obsidian-border/80 dark:bg-obsidian-bg/65"
        >
          <div className="mx-auto flex w-full max-w-[1520px] items-center gap-4 overflow-x-auto px-6 py-2 lg:px-8">
            {GROUPS.map((groupName, gIdx) => {
              const items = visibleItems.filter((i) => i.group === groupName);
              if (items.length === 0) return null;

              return (
                <div key={groupName} className="flex shrink-0 items-center gap-1.5">
                  {gIdx > 0 && (
                    <span
                      aria-hidden="true"
                      className="mr-2 h-5 w-px bg-stone-300/80 dark:bg-obsidian-border"
                    />
                  )}
                  <span className="mr-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-stone-400 dark:text-stone-500">
                    {groupName}
                  </span>
                  {items.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      item.href === "/"
                        ? pathname === "/"
                        : pathname === item.href ||
                          pathname.startsWith(`${item.href}/`);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          isActive
                            ? "bg-terracotta-700 text-white shadow-sm dark:bg-obsidian-amber dark:text-stone-950 dark:font-bold"
                            : "text-stone-600 hover:bg-white hover:text-stone-900 dark:text-stone-300 dark:hover:bg-obsidian-card dark:hover:text-white"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{item.shortLabel}</span>
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Drawer móvil agrupado */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-stone-950/65 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col border-r border-stone-200 bg-[#fffdf9] shadow-2xl dark:border-obsidian-border dark:bg-obsidian-surface">
            <div className="flex items-center justify-between border-b border-stone-200/80 px-5 py-4 dark:border-obsidian-border">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-terracotta-700 to-amber-600 text-white">
                  <Wheat className="h-5 w-5" />
                </div>
                <div>
                  <span className="font-editorial text-lg font-bold text-stone-900 dark:text-stone-50">
                    PALVETI
                  </span>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-obsidian-amber">
                    Atelier Masa Madre
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Cerrar menú"
                className="rounded-xl p-1.5 text-stone-500 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-obsidian-elevated"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
              {GROUPS.map((groupName) => {
                const items = visibleItems.filter((i) => i.group === groupName);
                if (items.length === 0) return null;

                return (
                  <div key={groupName}>
                    <p className="mb-2 px-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-stone-400 dark:text-stone-500">
                      {groupName}
                    </p>
                    <div className="space-y-1">
                      {items.map((item) => {
                        const Icon = item.icon;
                        const isActive =
                          item.href === "/"
                            ? pathname === "/"
                            : pathname === item.href ||
                              pathname.startsWith(`${item.href}/`);

                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileOpen(false)}
                            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                              isActive
                                ? "bg-terracotta-700 text-white shadow-sm dark:bg-obsidian-amber dark:text-stone-950"
                                : "text-stone-700 hover:bg-linen-100 dark:text-stone-300 dark:hover:bg-obsidian-card"
                            }`}
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </nav>

            <div className="border-t border-stone-200/80 p-4 dark:border-obsidian-border">
              <div className="mb-3 rounded-xl bg-linen-100 px-3 py-2.5 dark:bg-obsidian-card">
                <p className="truncate text-xs font-bold text-stone-900 dark:text-white">
                  {user.name}
                </p>
                <p className="truncate text-[11px] text-stone-500 dark:text-stone-400">
                  {USER_ROLE_LABELS[user.role] ?? user.role} · {user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="btn-secondary w-full text-xs"
              >
                <LogOut className="h-4 w-4" />
                {loggingOut ? "Cerrando sesión..." : "Cerrar sesión"}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Paleta de comandos rápida (Ctrl + K) */}
      {commandOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-start justify-center bg-stone-950/65 px-4 pt-[12vh] backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCommandOpen(false);
          }}
        >
          <div className="app-card w-full max-w-lg overflow-hidden shadow-atelier-lg">
            <div className="flex items-center gap-3 border-b border-stone-200/80 px-4 py-3.5 dark:border-obsidian-border">
              <Search className="h-4 w-4 shrink-0 text-terracotta-600 dark:text-obsidian-amber" />
              <input
                autoFocus
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSelectedIndex((prev) =>
                      filteredCommandItems.length > 0
                        ? (prev + 1) % filteredCommandItems.length
                        : 0
                    );
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSelectedIndex((prev) =>
                      filteredCommandItems.length > 0
                        ? (prev - 1 + filteredCommandItems.length) %
                          filteredCommandItems.length
                        : 0
                    );
                  } else if (e.key === "Enter") {
                    const target = filteredCommandItems[selectedIndex];
                    if (target) handleCommandNavigate(target.href);
                  }
                }}
                placeholder="Buscar módulo (ej. Recetas, Pedidos, Usuarios, Finanzas)..."
                className="w-full bg-transparent text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none dark:text-stone-100"
              />
              <button
                type="button"
                onClick={() => setCommandOpen(false)}
                className="rounded-lg px-2 py-1 text-[11px] font-semibold text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-obsidian-elevated"
              >
                ESC
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {filteredCommandItems.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-stone-500">
                  No se encontraron módulos para &ldquo;{commandQuery}&rdquo;.
                </p>
              ) : (
                filteredCommandItems.map((item, idx) => {
                  const Icon = item.icon;
                  const active = idx === selectedIndex;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => handleCommandNavigate(item.href)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                        active
                          ? "bg-terracotta-50 text-terracotta-950 dark:bg-obsidian-elevated dark:text-white"
                          : "text-stone-700 hover:bg-linen-100 dark:text-stone-300 dark:hover:bg-obsidian-card"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            active
                              ? "bg-terracotta-700 text-white dark:bg-obsidian-amber dark:text-stone-950"
                              : "bg-linen-200 text-stone-600 dark:bg-obsidian-card dark:text-stone-300"
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">{item.label}</p>
                          <p className="truncate text-xs text-stone-500 dark:text-stone-400">
                            {item.description}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                        {item.group}
                        {active && <CornerDownLeft className="h-3 w-3" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Contenido principal con máxima amplitud */}
      <main className="mx-auto w-full max-w-[1520px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 print:max-w-none print:p-0">
        {children}
      </main>
    </div>
  );
}
