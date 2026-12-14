"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, Plus, CheckCircle2, History, Eye, EyeOff } from "lucide-react";
import { SmartTable } from "@/components/ui/SmartTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { formatDateTimeCO, USER_ROLE_LABELS } from "@/lib/format";

interface UserDto {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "BAKER" | "VIEWER";
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

interface AuditLogDto {
  id: string;
  action: string;
  entity: string;
  summary: string;
  ipAddress: string | null;
  createdAt: string;
  user: { name: string; email: string; role: string } | null;
}

export default function UsuariosPage() {
  const [users, setUsers] = useState<UserDto[]>([]);
  const [logs, setLogs] = useState<AuditLogDto[]>([]);
  const [forbidden, setForbidden] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"ADMIN" | "BAKER" | "VIEWER">("BAKER");
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    const [uRes, aRes] = await Promise.all([
      fetch("/api/users"),
      fetch("/api/audit-logs?limit=150"),
    ]);

    if (uRes.status === 403 || aRes.status === 403) {
      setForbidden(true);
      return;
    }

    const [uJson, aJson] = await Promise.all([uRes.json(), aRes.json()]);
    setUsers(uJson.users ?? []);
    setLogs(aJson.logs ?? []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role, isActive: true }),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "No se pudo crear el usuario.");
        return;
      }
      setModalOpen(false);
      setName("");
      setEmail("");
      setPassword("");
      setShowPassword(false);
      setToast("Usuario creado correctamente.");
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (u: UserDto) => {
    const res = await fetch(`/api/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "No se pudo actualizar.");
      return;
    }
    await loadData();
  };

  const handleRoleChange = async (
    u: UserDto,
    nextRole: "ADMIN" | "BAKER" | "VIEWER"
  ) => {
    await fetch(`/api/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: nextRole }),
    });
    await loadData();
  };

  if (forbidden) {
    return (
      <div className="app-card p-10 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-rose-600" />
        <h1 className="mt-3 text-xl font-black text-slate-900 dark:text-white">
          Acceso Restringido a Administradores
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Solo los usuarios con rol <strong>ADMIN</strong> pueden gestionar cuentas y consultar el historial de auditoría.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Usuarios (RBAC) y Auditoría
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Administra roles de acceso (ADMIN, Panadero, Consulta) y revisa la trazabilidad completa en AuditLog.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          Nuevo Usuario
        </button>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-600/50 dark:bg-emerald-950/50 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Tabla Usuarios */}
      <div className="space-y-2.5">
        <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
          Cuentas Registradas ({users.length})
        </h2>
        <SmartTable minWidthClass="min-w-[820px]" isEmpty={users.length === 0}>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Correo</th>
              <th>Rol RBAC</th>
              <th>Estado</th>
              <th>Último Acceso</th>
              <th className="text-right">Acción</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td className="font-bold text-slate-900 dark:text-white">
                  {u.name}
                </td>
                <td className="text-xs font-medium">{u.email}</td>
                <td>
                  <select
                    value={u.role}
                    onChange={(e) =>
                      handleRoleChange(
                        u,
                        e.target.value as "ADMIN" | "BAKER" | "VIEWER"
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold dark:border-cyber-border dark:bg-cyber-card"
                  >
                    {Object.entries(USER_ROLE_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <StatusBadge
                    code={u.isActive ? "OK" : "CANCELLED"}
                    label={u.isActive ? "Activo" : "Inactivo"}
                  />
                </td>
                <td className="text-xs">{formatDateTimeCO(u.lastLoginAt)}</td>
                <td className="text-right">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(u)}
                    className="btn-secondary py-1.5 text-xs"
                  >
                    {u.isActive ? "Desactivar" : "Reactivar"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </SmartTable>
      </div>

      {/* Tabla AuditLog */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-vinotinto-800 dark:text-cyber-pink" />
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Registro de Auditoría (AuditLog)
          </h2>
        </div>
        <SmartTable
          minWidthClass="min-w-[880px]"
          isEmpty={logs.length === 0}
          emptyMessage="Sin eventos registrados aún."
        >
          <thead>
            <tr>
              <th>Fecha y Hora</th>
              <th>Usuario</th>
              <th>Acción</th>
              <th>Módulo</th>
              <th>Detalle</th>
              <th>IP</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="whitespace-nowrap text-xs font-semibold">
                  {formatDateTimeCO(log.createdAt)}
                </td>
                <td className="text-xs font-bold">
                  {log.user?.name ?? "Sistema"}
                </td>
                <td>
                  <StatusBadge code="APPROVED" label={log.action} />
                </td>
                <td className="text-xs font-semibold">{log.entity}</td>
                <td className="text-xs text-slate-700 dark:text-slate-200">
                  {log.summary}
                </td>
                <td className="text-xs text-slate-500">{log.ipAddress || "—"}</td>
              </tr>
            ))}
          </tbody>
        </SmartTable>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setShowPassword(false);
        }}
        title="Crear Nuevo Usuario"
        subtitle="Contraseña cifrada con bcryptjs (mínimo 8 caracteres)."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div>
            <label className="app-label">Nombre Completo</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="app-input"
            />
          </div>
          <div>
            <label className="app-label">Correo Electrónico</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="app-input"
            />
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="new-user-password" className="app-label !mb-0">
                Contraseña (mín. 8 caracteres)
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-pressed={showPassword}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-vinotinto-800 transition-colors hover:text-vinotinto-900 dark:text-cyber-pink dark:hover:text-pink-300"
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
            <input
              id="new-user-password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="app-input"
            />
          </div>
          <div>
            <label className="app-label">Rol</label>
            <select
              value={role}
              onChange={(e) =>
                setRole(e.target.value as "ADMIN" | "BAKER" | "VIEWER")
              }
              className="app-input"
            >
              <option value="ADMIN">Administrador (Control total + Usuarios)</option>
              <option value="BAKER">Panadero (Operación diaria)</option>
              <option value="VIEWER">Consulta (Solo lectura)</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setModalOpen(false);
                setShowPassword(false);
              }}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Creando..." : "Crear Usuario"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
