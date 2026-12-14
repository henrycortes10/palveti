"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Lock,
  Mail,
  Wheat,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  Flame,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo iniciar sesión.");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Error de conexión con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Panel editorial izquierdo */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-[#2b0913] p-12 text-[#fdf2f4] lg:col-span-6 lg:flex xl:col-span-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_15%_15%,rgba(196,40,84,0.42),transparent_60%),radial-gradient(ellipse_60%_50%_at_90%_85%,rgba(122,28,51,0.48),transparent_58%)]"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-vinotinto-800 via-vinotinto-600 to-rose-500 text-white shadow-lg">
            <Wheat className="h-6 w-6" />
          </div>
          <div>
            <p className="font-editorial text-2xl font-bold tracking-tight text-white">
              PALVETI
            </p>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-vinotinto-200">
              Atelier de Masa Madre
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-xl space-y-6">
          <p className="inline-flex items-center gap-2 rounded-full border border-vinotinto-300/30 bg-vinotinto-500/20 px-3.5 py-1 text-xs font-semibold text-vinotinto-100">
            <Flame className="h-3.5 w-3.5" />
            Control artesanal de precisión · Colombia (COP $)
          </p>
          <h1 className="font-editorial text-4xl font-bold leading-tight text-white xl:text-5xl">
            Cada gramo, cada pliegue y cada horneado bajo tu control.
          </h1>
          <p className="text-sm leading-relaxed text-rose-100/80">
            Administra fórmulas en porcentaje panadero, lotes de fermentación lenta,
            preventas por fecha de horneado, inventario con descuento automático y
            rentabilidad real en un solo obrador digital.
          </p>

          <div className="grid gap-3 pt-2 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-4 backdrop-blur-sm">
              <Scale className="h-5 w-5 text-vinotinto-300" />
              <p className="mt-2.5 text-xs font-bold text-white">Fórmulas Exactas</p>
              <p className="mt-1 text-[11px] text-rose-100/70">
                Escalado automático por peso y Modo Cocina.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-4 backdrop-blur-sm">
              <Flame className="h-5 w-5 text-rose-300" />
              <p className="mt-2.5 text-xs font-bold text-white">Fermentación</p>
              <p className="mt-1 text-[11px] text-rose-100/70">
                Bitácora de temperatura, bloque y frío.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-4 backdrop-blur-sm">
              <ShieldCheck className="h-5 w-5 text-emerald-300" />
              <p className="mt-2.5 text-xs font-bold text-white">Seguridad RBAC</p>
              <p className="mt-1 text-[11px] text-rose-100/70">
                Roles, auditoría completa y sesión HTTP-Only.
              </p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-rose-200/70">
          PALVETI · Sistema de Gestión para Panadería Artesanal de Masa Madre
        </p>
      </section>

      {/* Panel de acceso derecho */}
      <section className="relative flex flex-col items-center justify-center px-5 py-12 sm:px-10 lg:col-span-6 xl:col-span-5">
        <div className="absolute right-5 top-5 sm:right-8 sm:top-6">
          <ThemeToggle />
        </div>

        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-vinotinto-900 via-vinotinto-700 to-rose-600 text-white shadow-md">
              <Wheat className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-editorial text-2xl font-bold text-stone-900 dark:text-white">
                PALVETI
              </h1>
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                Atelier de Masa Madre
              </p>
            </div>
          </div>

          <div className="app-card p-7 sm:p-9">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-terracotta-700 dark:text-obsidian-amber">
              Acceso al Obrador
            </p>
            <h2 className="font-editorial mt-1.5 text-2xl font-bold text-stone-900 dark:text-white">
              Iniciar sesión
            </h2>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              Ingresa tus credenciales registradas para entrar al panel operativo.
            </p>

            {error && (
              <div className="mt-5 flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-600/60 dark:bg-rose-950/50 dark:text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="app-label" htmlFor="email">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-stone-400" />
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu-correo@ejemplo.com"
                    className="app-input pl-10"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label className="app-label !mb-0" htmlFor="password">
                    Contraseña
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-pressed={showPassword}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta-700 transition-colors hover:text-terracotta-900 dark:text-obsidian-amber dark:hover:text-amber-300"
                  >
                    {showPassword ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Ocultar contraseña
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        Mostrar contraseña
                      </>
                    )}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-stone-400" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="app-input pl-10"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary mt-2 w-full py-3 text-sm"
              >
                {loading ? "Validando acceso..." : "Entrar a PALVETI"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          <p className="mt-6 text-center text-xs text-stone-500 dark:text-stone-400">
            Sesión cifrada con cookie HTTP-Only · Sin accesos demo en producción
          </p>
        </div>
      </section>
    </div>
  );
}
