"use client";

import React, { useEffect, useState } from "react";
import {
  ShieldCheck,
  Plus,
  CheckCircle2,
  History,
  Eye,
  EyeOff,
  Pencil,
  AlertCircle,
} from "lucide-react";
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
  const [editingUser, setEditingUser] = useState<UserDto | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"ADMIN" | "BAKER" | "VIEWER">("BAKER");
  const [isActive, setIsActive] = useState(true);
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

  const closeModal = () => {
    setModalOpen(false);
    setEditingUser(null);
    setName("");
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setRole("BAKER");
    setIsActive(true);
    setFormError(null);
  };

  const openCreateModal = () => {
    setEditingUser(null);
    setName("");
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setRole("BAKER");
    setIsActive(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (u: UserDto) => {
    setEditingUser(u);
    setName(u.name);
    setEmail(u.email);
    setPassword("");
    setShowPassword(false);
    setRole(u.role);
    setIsActive(u.isActive);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmitUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    setPageError(null);

    try {
      const isEditing = Boolean(editingUser);
      const endpoint = isEditing
        ? `/api/users/${editingUser!.id}`
        : "/api/users";
      const method = isEditing ? "PATCH" : "POST";

      const payload: Record<string, unknown> = {
        name,
        email,
        role,
        isActive,
      };
      if (!isEditing || password.trim().length > 0) {
        payload.password = password;
      }

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(
          json.error ||
            (isEditing
              ? "No se pudo actualizar el usuario."
              : "No se pudo crear el usuario.")
        );
        return;
      }

      closeModal();
      setToast(
        isEditing
          ? "Usuario actualizado correctamente."
          : "Usuario creado correctamente."
      );
      await loadData();
    } catch {
      setFormError("Error de conexión al guardar los cambios.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (u: UserDto) => {
    setPageError(null);
    const res = await fetch(`/api/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    const json = await res.json();
    if (!res.ok) {
      setPageError(json.error || "No se pudo actualizar el estado del usuario.");
      return;
    }
    setToast(
      !u.isActive
        ? `Usuario ${u.name} reactivado.`
        : `Usuario ${u.name} desactivado.`
    );
    await loadData();
  };

  const handleRoleChange = async (
    u: UserDto,
    nextRole: "ADMIN" | "BAKER" | "VIEWER"
  ) => {
    setPageError(null);
    const res = await fetch(`/api/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: nextRole }),
    });
    const json = await res.json();
    if (!res.ok) {
      setPageError(json.error || "No se pudo cambiar el rol del usuario.");
      return;
    }
    setToast(`Rol de ${u.name} actualizado.`);
    await loadData();
  };

  if (forbidden) {
    return (
      <div className="app-card p-10 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-rose-600" />
        <h1 className="mt-3 text-xl font-black text-slate-900 dark:text-white">
          Acceso Restringido a Administradores
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Solo los usuarios con rol <strong>ADMIN</strong> pueden gestionar cuentas y consultar el historial de auditoría.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-bold tracking-tight text-stone-900 dark:text-stone-50 sm:text-4xl">
            Usuarios (RBAC) y Auditoría
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Administra roles de acceso (ADMIN, Panadero, Consulta), edita cuentas y revisa la trazabilidad completa en AuditLog.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          Nuevo Usuario
        </button>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-600/50 dark:bg-emerald-950/50 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      {pageError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 dark:border-rose-600/50 dark:bg-rose-950/50 dark:text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {pageError}
        </div>
      )}

      {/* Tabla Usuarios */}
      <div className="space-y-2.5">
        <h2 className="font-editorial text-lg font-bold text-stone-900 dark:text-stone-50">
          Cuentas Registradas ({users.length})
        </h2>
        <SmartTable minWidthClass="min-w-[860px]" isEmpty={users.length === 0}>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Correo</th>
              <th>Rol RBAC</th>
              <th>Estado</th>
              <th>Último Acceso</th>
              <th className="text-right">Acciones</th>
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
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-800 dark:border-obsidian-border dark:bg-obsidian-card dark:text-stone-100"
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
                  <div className="inline-flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(u)}
                      className="btn-secondary py-1.5 text-xs"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(u)}
                      className="btn-secondary py-1.5 text-xs"
                    >
                      {u.isActive ? "Desactivar" : "Reactivar"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </SmartTable>
      </div>

      {/* Tabla AuditLog */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-terracotta-600 dark:text-obsidian-amber" />
          <h2 className="font-editorial text-lg font-bold text-stone-900 dark:text-stone-50">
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
        onClose={closeModal}
        title={editingUser ? "Editar Usuario" : "Crear Nuevo Usuario"}
        subtitle={
          editingUser
            ? "Actualiza nombre, correo, rol, estado o cambia la contraseña si lo deseas."
            : "Contraseña cifrada con bcryptjs (mínimo 8 caracteres)."
        }
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmitUser} className="space-y-4">
          {formError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-600/60 dark:bg-rose-950/50 dark:text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label htmlFor="user-name" className="app-label">
              Nombre Completo
            </label>
            <input
              id="user-name"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="app-input"
            />
          </div>

          <div>
            <label htmlFor="user-email" className="app-label">
              Correo Electrónico
            </label>
            <input
              id="user-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="app-input"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="user-password" className="app-label !mb-0">
                {editingUser
                  ? "Nueva Contraseña (opcional)"
                  : "Contraseña (mín. 8 caracteres)"}
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-pressed={showPassword}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta-700 transition-colors hover:text-terracotta-800 dark:text-amber-400 dark:hover:text-amber-300"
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
              id="user-password"
              type={showPassword ? "text" : "password"}
              required={!editingUser}
              minLength={editingUser && password.length === 0 ? undefined : 8}
              autoComplete="new-password"
              placeholder={
                editingUser
                  ? "Déjalo vacío para mantener la contraseña actual"
                  : "Mínimo 8 caracteres"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="app-input"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="user-role" className="app-label">
                Rol
              </label>
              <select
                id="user-role"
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

            {editingUser && (
              <div>
                <label htmlFor="user-status" className="app-label">
                  Estado de Cuenta
                </label>
                <select
                  id="user-status"
                  value={isActive ? "active" : "inactive"}
                  onChange={(e) => setIsActive(e.target.value === "active")}
                  className="app-input"
                >
                  <option value="active">Activo</option>
                  <option value="inactive">Inactivo</option>
                </select>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={closeModal}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving
                ? editingUser
                  ? "Guardando..."
                  : "Creando..."
                : editingUser
                  ? "Guardar Cambios"
                  : "Crear Usuario"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
