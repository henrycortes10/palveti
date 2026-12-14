"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ChefHat,
  Calculator,
  Package,
  Flame,
  ShoppingBag,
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
  CalendarDays,
  Wrench,
  Bell,
  AlertTriangle,
  CheckCheck,
  ArrowRight,
  Info,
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

interface NotificationDto {
  id: string;
  category: "INVENTORY" | "BAKING" | "TASK" | "MAINTENANCE" | "ORDER";
  severity: "CRITICAL" | "WARNING" | "INFO";
  title: string;
  message: string;
  href: string;
  date: string;
}

const NOTIF_CATEGORY_LABELS: Record<NotificationDto["category"], string> = {
  INVENTORY: "Insumos",
  BAKING: "Horneos",
  TASK: "Tareas / Aseo",
  MAINTENANCE: "Equipos",
  ORDER: "Pedidos",
};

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
    href: "/calendario",
    label: "Calendario de Tareas",
    shortLabel: "Calendario",
    description: "Agenda de aseos generales, horneos, compras y tareas",
    group: "Obrador",
    icon: CalendarDays,
  },
  {
    href: "/pedidos",
    label: "Pedidos y Clientes",
    shortLabel: "Pedidos",
    description: "Preventas por canal, clientes inline y sincronización automática",
    group: "Comercial",
    icon: ShoppingBag,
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
    href: "/finanzas",
    label: "Reportes y Finanzas",
    shortLabel: "Finanzas",
    description: "Ingresos automáticos, egresos, flujo de caja y Excel",
    group: "Comercial",
    icon: BarChart3,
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
    href: "/mantenimiento",
    label: "Mantenimiento de Equipos",
    shortLabel: "Mantenimiento",
    description: "Control preventivo, correctivo y hoja de vida de equipos",
    group: "Control",
    icon: Wrench,
  },
  {
    href: "/notificaciones",
    label: "Centro de Notificaciones",
    shortLabel: "Alertas",
    description: "Alertas de stock, aseos, horneos y mantenimientos",
    group: "Control",
    icon: Bell,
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

const READ_STORAGE_KEY = "palveti-read-notifications-v1";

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

  // Centro de notificaciones (campana superior)
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationDto[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const notifRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications");
      if (!res.ok) return;
      const json = await res.json();
      setNotifications(json.notifications ?? []);
    } catch {
      // Silencioso en cabecera
    }
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(READ_STORAGE_KEY);
      if (saved) setReadIds(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications, pathname]);

  useEffect(() => {
    if (!notifOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [notifOpen]);

  const markAsRead = (id: string) => {
    setReadIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id].slice(-200);
      try {
        window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const markAllAsRead = () => {
    const allIds = notifications.map((n) => n.id);
    setReadIds(allIds);
    try {
      window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(allIds));
    } catch {
      // ignore
    }
  };

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !readIds.includes(n.id)),
    [notifications, readIds]
  );

  const criticalUnread = unreadNotifications.filter(
    (n) => n.severity === "CRITICAL"
  ).length;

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
        setNotifOpen(false);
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
      <header className="no-print sticky top-0 z-40 border-b border-rose-950/10 bg-[#fffdfd]/92 backdrop-blur-md dark:border-obsidian-border dark:bg-obsidian-surface/92">
        {/* Fila 1: Marca, Buscador Rápido Ctrl+K, Campana de Notificaciones, Tema y Usuario */}
        <div className="mx-auto flex w-full max-w-[1520px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir navegación"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-300/90 bg-white text-stone-700 transition hover:border-vinotinto-500 hover:text-vinotinto-700 lg:hidden dark:border-obsidian-border dark:bg-obsidian-card dark:text-stone-200"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link href="/" className="group flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-vinotinto-900 via-vinotinto-700 to-rose-600 text-white shadow-sm transition-transform group-hover:scale-105">
                <Wheat className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-2">
                  <span className="font-editorial text-xl font-bold tracking-tight text-stone-900 dark:text-stone-50">
                    PALVETI
                  </span>
                  <span className="hidden rounded-full border border-vinotinto-200 bg-vinotinto-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-vinotinto-800 sm:inline-flex dark:border-vinotinto-500/40 dark:bg-vinotinto-950/70 dark:text-rose-200">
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
            className="hidden w-full max-w-xs items-center justify-between gap-3 rounded-full border border-stone-300/80 bg-linen-100/80 px-4 py-2 text-xs font-medium text-stone-500 transition hover:border-vinotinto-400 hover:bg-white hover:text-stone-800 md:flex dark:border-obsidian-border dark:bg-obsidian-card dark:text-stone-400 dark:hover:border-vinotinto-400/60 dark:hover:text-stone-200"
          >
            <span className="inline-flex items-center gap-2">
              <Search className="h-3.5 w-3.5 text-vinotinto-700 dark:text-rose-300" />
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

            {/* Campana — Centro de Notificaciones */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  loadNotifications();
                }}
                aria-label="Centro de Notificaciones"
                title="Centro de Notificaciones"
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-stone-300/90 bg-white text-stone-700 shadow-sm transition hover:border-vinotinto-500 hover:bg-vinotinto-50 hover:text-vinotinto-800 dark:border-obsidian-border dark:bg-obsidian-card dark:text-rose-100 dark:hover:border-vinotinto-400"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifications.length > 0 && (
                  <span
                    className={`absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[10px] font-extrabold text-white shadow-sm ${
                      criticalUnread > 0
                        ? "bg-rose-600"
                        : "bg-vinotinto-800 dark:bg-vinotinto-600"
                    }`}
                  >
                    {unreadNotifications.length > 99
                      ? "99+"
                      : unreadNotifications.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="app-card absolute right-0 top-12 z-50 w-[340px] max-w-[92vw] overflow-hidden shadow-atelier-lg sm:w-[390px]">
                  <div className="flex items-center justify-between border-b border-stone-200/80 bg-linen-100/80 px-4 py-3 dark:border-obsidian-border dark:bg-obsidian-surface">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-vinotinto-900 dark:text-rose-200">
                        Centro de Notificaciones
                      </p>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400">
                        {unreadNotifications.length} sin leer · {notifications.length} alertas activas
                      </p>
                    </div>
                    {unreadNotifications.length > 0 && (
                      <button
                        type="button"
                        onClick={markAllAsRead}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-vinotinto-800 hover:underline dark:text-rose-300"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Marcar leídas
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 divide-y divide-stone-100 overflow-y-auto dark:divide-obsidian-border/60">
                    {notifications.length === 0 ? (
                      <div className="px-5 py-8 text-center">
                        <Bell className="mx-auto h-8 w-8 text-emerald-500 opacity-75" />
                        <p className="mt-2 text-xs font-bold text-stone-700 dark:text-stone-200">
                          Todo está bajo control
                        </p>
                        <p className="mt-0.5 text-[11px] text-stone-500">
                          No hay desabastecimientos, tareas vencidas ni alertas pendientes.
                        </p>
                      </div>
                    ) : (
                      notifications.slice(0, 8).map((n) => {
                        const isRead = readIds.includes(n.id);
                        return (
                          <Link
                            key={n.id}
                            href={n.href}
                            onClick={() => {
                              markAsRead(n.id);
                              setNotifOpen(false);
                            }}
                            className={`flex items-start gap-3 px-4 py-3 transition hover:bg-vinotinto-50/50 dark:hover:bg-obsidian-elevated/70 ${
                              isRead ? "opacity-65" : ""
                            }`}
                          >
                            <span
                              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                                n.severity === "CRITICAL"
                                  ? "bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300"
                                  : n.severity === "WARNING"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                                  : "bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300"
                              }`}
                            >
                              {n.severity === "INFO" ? (
                                <Info className="h-3.5 w-3.5" />
                              ) : (
                                <AlertTriangle className="h-3.5 w-3.5" />
                              )}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="rounded bg-linen-200 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-stone-700 dark:bg-obsidian-card dark:text-stone-300">
                                  {NOTIF_CATEGORY_LABELS[n.category]}
                                </span>
                                {!isRead && (
                                  <span className="h-1.5 w-1.5 rounded-full bg-vinotinto-700 dark:bg-rose-400" />
                                )}
                              </div>
                              <p className="mt-1 truncate text-xs font-bold text-stone-900 dark:text-white">
                                {n.title}
                              </p>
                              <p className="mt-0.5 line-clamp-2 text-[11px] text-stone-500 dark:text-stone-400">
                                {n.message}
                              </p>
                            </div>
                          </Link>
                        );
                      })
                    )}
                  </div>

                  <div className="border-t border-stone-200/80 bg-linen-100/60 px-4 py-2.5 dark:border-obsidian-border dark:bg-obsidian-surface">
                    <Link
                      href="/notificaciones"
                      onClick={() => setNotifOpen(false)}
                      className="flex items-center justify-center gap-1.5 text-xs font-bold text-vinotinto-800 hover:underline dark:text-rose-300"
                    >
                      Ver Centro de Notificaciones completo
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <ThemeToggle />

            <div className="hidden items-center gap-2.5 rounded-full border border-stone-200/90 bg-linen-100/80 py-1 pl-1.5 pr-3 sm:flex dark:border-obsidian-border dark:bg-obsidian-card">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-vinotinto-800 text-[11px] font-bold text-white dark:bg-vinotinto-600 dark:text-white">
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
                            ? "bg-vinotinto-800 text-white shadow-sm dark:bg-vinotinto-600 dark:text-white dark:font-bold"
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
          <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col border-r border-rose-950/10 bg-[#fffdfd] shadow-2xl dark:border-obsidian-border dark:bg-obsidian-surface">
            <div className="flex items-center justify-between border-b border-stone-200/80 px-5 py-4 dark:border-obsidian-border">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-vinotinto-900 via-vinotinto-700 to-rose-600 text-white">
                  <Wheat className="h-5 w-5" />
                </div>
                <div>
                  <span className="font-editorial text-lg font-bold text-stone-900 dark:text-stone-50">
                    PALVETI
                  </span>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-rose-300">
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
                                ? "bg-vinotinto-800 text-white shadow-sm dark:bg-vinotinto-600 dark:text-white"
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
              <Search className="h-4 w-4 shrink-0 text-vinotinto-700 dark:text-rose-300" />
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
                placeholder="Buscar módulo (ej. Calendario, Mantenimiento, Pedidos, Alertas)..."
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
                          ? "bg-vinotinto-50 text-vinotinto-950 dark:bg-obsidian-elevated dark:text-white"
                          : "text-stone-700 hover:bg-linen-100 dark:text-stone-300 dark:hover:bg-obsidian-card"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            active
                              ? "bg-vinotinto-800 text-white dark:bg-vinotinto-600 dark:text-white"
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
