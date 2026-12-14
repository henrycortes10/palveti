"use client";

import React, { useEffect, useState } from "react";
import { Building2, Save, CheckCircle2, ImagePlus } from "lucide-react";

export default function ConfiguracionPage() {
  const [businessName, setBusinessName] = useState("");
  const [nit, setNit] = useState("");
  const [dv, setDv] = useState("");
  const [taxRegime, setTaxRegime] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [department, setDepartment] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [pdfFooterNote, setPdfFooterNote] = useState("");
  const [defaultMarginPct, setDefaultMarginPct] = useState("45");
  const [overheadCostPerUnit, setOverheadCostPerUnit] = useState("0");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/settings/company")
      .then((res) => res.json())
      .then((json) => {
        const s = json.settings;
        if (!s) return;
        setBusinessName(s.businessName ?? "");
        setNit(s.nit ?? "");
        setDv(s.dv ?? "");
        setTaxRegime(s.taxRegime ?? "");
        setAddress(s.address ?? "");
        setCity(s.city ?? "");
        setDepartment(s.department ?? "");
        setPhone(s.phone ?? "");
        setEmail(s.email ?? "");
        setWebsite(s.website ?? "");
        setLogoUrl(s.logoUrl ?? "");
        setPdfFooterNote(s.pdfFooterNote ?? "");
        setDefaultMarginPct(String(s.defaultMarginPct ?? 45));
        setOverheadCostPerUnit(String(s.overheadCostPerUnit ?? 0));
      });
  }, []);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setLogoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch("/api/settings/company", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          nit,
          dv,
          taxRegime,
          address,
          city,
          department,
          phone,
          email,
          website,
          logoUrl,
          pdfFooterNote,
          defaultMarginPct: Number(defaultMarginPct || 0),
          overheadCostPerUnit: Number(overheadCostPerUnit || 0),
        }),
      });
      if (res.ok) setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
          Datos de Empresa y Membrete PDF
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Configura tus datos reales de Colombia (NIT/RUT DIAN, régimen, dirección y logo). Se aplican automáticamente a todos los documentos PDF impresos.
        </p>
      </div>

      {saved && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-600/50 dark:bg-emerald-950/50 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4" />
          Datos de empresa actualizados correctamente.
        </div>
      )}

      <form onSubmit={handleSubmit} className="app-card space-y-5 p-6">
        <div className="flex items-center gap-3 border-b border-slate-200 pb-4 dark:border-cyber-border">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Identidad Corporativa (DIAN / Membrete)
            </h2>
            <p className="text-xs text-slate-500">
              Ningún dato ficticio viene quemado en el sistema; completa solo lo que quieras mostrar.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-6">
          <div className="sm:col-span-3">
            <label className="app-label">Nombre Comercial / Razón Social</label>
            <input
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Ej: PALVETI Panadería Artesanal"
              className="app-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="app-label">NIT / RUT</label>
            <input
              value={nit}
              onChange={(e) => setNit(e.target.value)}
              placeholder="Sin puntos ni guiones"
              className="app-input"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="app-label">DV</label>
            <input
              maxLength={2}
              value={dv}
              onChange={(e) => setDv(e.target.value)}
              placeholder="0"
              className="app-input"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="app-label">Régimen Tributario (DIAN)</label>
            <input
              value={taxRegime}
              onChange={(e) => setTaxRegime(e.target.value)}
              placeholder="Ej: No responsable de IVA / Régimen Simple"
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
            <label className="app-label">Dirección</label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="app-input"
            />
          </div>
          <div>
            <label className="app-label">Ciudad</label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="app-input"
            />
          </div>
          <div>
            <label className="app-label">Departamento</label>
            <input
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="app-input"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="app-label">Correo electrónico</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="app-input"
            />
          </div>
          <div>
            <label className="app-label">Sitio Web / Instagram</label>
            <input
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="@palveti"
              className="app-input"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="app-label">Margen Sugerido por Defecto (%)</label>
            <input
              type="number"
              step="any"
              value={defaultMarginPct}
              onChange={(e) => setDefaultMarginPct(e.target.value)}
              className="app-input"
            />
          </div>
          <div>
            <label className="app-label">Costos Indirectos Base / Hogaza (COP)</label>
            <input
              type="number"
              step="any"
              value={overheadCostPerUnit}
              onChange={(e) => setOverheadCostPerUnit(e.target.value)}
              className="app-input"
            />
          </div>
        </div>

        <div>
          <label className="app-label">Logo para Membrete PDF (Opcional)</label>
          <div className="flex flex-wrap items-center gap-3">
            {logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt="Logo empresa"
                className="h-14 w-14 rounded-xl border border-slate-200 object-contain p-1"
              />
            )}
            <label className="btn-secondary cursor-pointer text-xs">
              <ImagePlus className="h-4 w-4" />
              Subir imagen de logo
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>
            {logoUrl && (
              <button
                type="button"
                onClick={() => setLogoUrl("")}
                className="text-xs font-semibold text-rose-600 underline"
              >
                Quitar logo
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="app-label">Nota al Pie de Documentos PDF</label>
          <input
            value={pdfFooterNote}
            onChange={(e) => setPdfFooterNote(e.target.value)}
            placeholder="Ej: Pan artesanal de fermentación lenta natural — Elaborado en Colombia."
            className="app-input"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? "Guardando..." : "Guardar Configuración"}
          </button>
        </div>
      </form>
    </div>
  );
}
