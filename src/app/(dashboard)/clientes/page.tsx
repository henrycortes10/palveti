"use client";

import React, { useEffect, useState } from "react";
import { Users, Plus, Edit3, Trash2, CheckCircle2 } from "lucide-react";
import { SmartTable } from "@/components/ui/SmartTable";
import { Modal } from "@/components/ui/Modal";
import { formatCOP, formatDateCO } from "@/lib/format";

interface CustomerDto {
  id: string;
  name: string;
  documentType: string;
  documentNumber: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  neighborhood: string | null;
  breadPreferences: string | null;
  notes: string | null;
  ordersCount: number;
  totalSpent: number;
  lastOrderDate: string | null;
}

export default function ClientesPage() {
  const [customers, setCustomers] = useState<CustomerDto[]>([]);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerDto | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [documentType, setDocumentType] = useState("CC");
  const [documentNumber, setDocumentNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [breadPreferences, setBreadPreferences] = useState("");
  const [notes, setNotes] = useState("");

  const loadData = async () => {
    const res = await fetch("/api/customers");
    const json = await res.json();
    setCustomers(json.customers ?? []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDocumentType("CC");
    setDocumentNumber("");
    setPhone("");
    setEmail("");
    setAddress("");
    setNeighborhood("");
    setBreadPreferences("");
    setNotes("");
    setModalOpen(true);
  };

  const openEdit = (c: CustomerDto) => {
    setEditing(c);
    setName(c.name);
    setDocumentType(c.documentType || "NONE");
    setDocumentNumber(c.documentNumber ?? "");
    setPhone(c.phone ?? "");
    setEmail(c.email ?? "");
    setAddress(c.address ?? "");
    setNeighborhood(c.neighborhood ?? "");
    setBreadPreferences(c.breadPreferences ?? "");
    setNotes(c.notes ?? "");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/customers/${editing.id}` : "/api/customers";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          documentType,
          documentNumber: documentNumber || null,
          phone: phone || null,
          email: email || null,
          address: address || null,
          neighborhood: neighborhood || null,
          breadPreferences: breadPreferences || null,
          notes: notes || null,
        }),
      });
      if (!res.ok) {
        const json = await res.json();
        alert(json.error || "No se pudo guardar el cliente.");
        return;
      }
      setModalOpen(false);
      setToast(editing ? "Cliente actualizado." : "Cliente agregado al directorio.");
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: CustomerDto) => {
    if (!window.confirm(`¿Eliminar o archivar al cliente "${c.name}"?`)) return;
    await fetch(`/api/customers/${c.id}`, { method: "DELETE" });
    await loadData();
  };

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.phone ?? "").includes(search) ||
      (c.breadPreferences ?? "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Directorio de Clientes
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Guarda datos de contacto, documento (CC/NIT DIAN) y preferencias de pan de cada cliente habitual.
          </p>
        </div>

        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          Nuevo Cliente
        </button>
      </div>

      {toast && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-600/50 dark:bg-emerald-950/50 dark:text-emerald-200">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {toast}
          </span>
          <button type="button" onClick={() => setToast(null)} className="text-xs underline">
            Cerrar
          </button>
        </div>
      )}

      <div className="app-card flex items-center justify-between gap-3 p-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre, WhatsApp o preferencia de pan..."
          className="app-input max-w-md"
        />
        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
          <Users className="h-4 w-4" />
          {filtered.length} clientes
        </span>
      </div>

      <SmartTable
        minWidthClass="min-w-[940px]"
        isEmpty={filtered.length === 0}
        emptyMessage="Aún no hay clientes registrados."
      >
        <thead>
          <tr>
            <th>Cliente</th>
            <th>Contacto</th>
            <th>Dirección / Barrio</th>
            <th>Preferencias de Pan</th>
            <th className="text-right">Pedidos</th>
            <th className="text-right">Total Compras</th>
            <th>Último Pedido</th>
            <th className="text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((c) => (
            <tr key={c.id}>
              <td>
                <p className="font-bold text-slate-900 dark:text-white">
                  {c.name}
                </p>
                {c.documentNumber && (
                  <p className="text-xs text-slate-500">
                    {c.documentType}: {c.documentNumber}
                  </p>
                )}
              </td>
              <td className="text-xs">
                <p className="font-semibold">{c.phone || "—"}</p>
                <p className="text-slate-500">{c.email || ""}</p>
              </td>
              <td className="text-xs">
                <p>{c.address || "—"}</p>
                <p className="text-slate-500">{c.neighborhood || ""}</p>
              </td>
              <td className="max-w-xs text-xs font-medium text-vinotinto-900 dark:text-amber-300">
                {c.breadPreferences || "Sin preferencias anotadas"}
              </td>
              <td className="text-right font-bold">{c.ordersCount}</td>
              <td className="text-right font-bold text-emerald-700 dark:text-emerald-400">
                {formatCOP(c.totalSpent)}
              </td>
              <td className="text-xs">{formatDateCO(c.lastOrderDate)}</td>
              <td className="text-right">
                <div className="inline-flex gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(c)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-vinotinto-800"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </SmartTable>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Editar Cliente" : "Nuevo Cliente"}
        subtitle="Registra preferencias de pan para personalizar cada entrega."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="app-label">Nombre Completo / Razón Social</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Teléfono / WhatsApp</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+57 300 000 0000"
                className="app-input"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="app-label">Tipo Documento</label>
              <select
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                className="app-input"
              >
                <option value="NONE">Sin documento</option>
                <option value="CC">Cédula (CC)</option>
                <option value="NIT">NIT / RUT</option>
                <option value="CE">Cédula Extranjería</option>
                <option value="PASSPORT">Pasaporte</option>
              </select>
            </div>
            <div>
              <label className="app-label">Número Documento</label>
              <input
                value={documentNumber}
                onChange={(e) => setDocumentNumber(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Correo electrónico</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="app-input"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="app-label">Dirección</label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Barrio / Ciudad</label>
              <input
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="app-input"
              />
            </div>
          </div>

          <div>
            <label className="app-label">Preferencias de Pan</label>
            <textarea
              rows={2}
              value={breadPreferences}
              onChange={(e) => setBreadPreferences(e.target.value)}
              placeholder="Ej: Corteza bien tostada, hogaza tajada, sin ajonjolí..."
              className="app-input"
            />
          </div>

          <div>
            <label className="app-label">Notas Adicionales</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="app-input"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Guardando..." : "Guardar Cliente"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
