"use client";

import React from "react";
import { Printer } from "lucide-react";

export interface CompanySettingsDto {
  businessName: string;
  nit: string;
  dv: string;
  taxRegime: string;
  address: string;
  city: string;
  department: string;
  phone: string;
  email: string;
  website: string;
  logoUrl: string;
  pdfFooterNote: string;
}

interface PdfSheetProps {
  title: string;
  subtitle?: string;
  documentCode?: string;
  company: CompanySettingsDto | null;
  children: React.ReactNode;
  showPrintButton?: boolean;
}

/**
 * Contenedor estándar para documentos PDF con window.print().
 * Siempre imprime en hoja blanca con texto oscuro de alto contraste
 * y membrete corporativo tomado dinámicamente de Configuración de Empresa.
 */
export function PdfSheet({
  title,
  subtitle,
  documentCode,
  company,
  children,
  showPrintButton = true,
}: PdfSheetProps) {
  const businessName = company?.businessName?.trim() || "PALVETI";
  const nitFormatted = company?.nit?.trim()
    ? `NIT ${company.nit.trim()}${company.dv?.trim() ? `-${company.dv.trim()}` : ""}`
    : null;
  const locationLine = [company?.address, company?.city, company?.department]
    .filter((v) => Boolean(v && v.trim()))
    .join(" · ");
  const contactLine = [company?.phone, company?.email, company?.website]
    .filter((v) => Boolean(v && v.trim()))
    .join(" · ");

  return (
    <div className="space-y-4">
      {showPrintButton && (
        <div className="no-print flex items-center justify-between rounded-xl border border-vinotinto-200 bg-vinotinto-50/70 px-4 py-3 dark:border-cyber-pink/40 dark:bg-cyber-card">
          <p className="text-xs font-medium text-vinotinto-900 dark:text-slate-200">
            Vista previa lista para imprimir o guardar como PDF en hoja blanca de alto contraste.
          </p>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-primary py-2 text-xs"
          >
            <Printer className="h-4 w-4" />
            Imprimir / Guardar PDF
          </button>
        </div>
      )}

      <div
        data-pdf-sheet="true"
        className="rounded-2xl border border-slate-300 bg-white p-6 text-slate-900 shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none"
      >
        {/* Membrete corporativo configurable */}
        <div className="pdf-header-bar pdf-avoid-break mb-5 flex flex-wrap items-start justify-between gap-4 border-b-2 border-vinotinto-800 pb-4">
          <div className="flex items-start gap-3">
            {company?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={company.logoUrl}
                alt={businessName}
                className="h-14 w-14 rounded-lg border border-slate-200 object-contain p-1"
              />
            ) : null}
            <div>
              <h2 className="pdf-accent text-xl font-black tracking-tight text-vinotinto-900">
                {businessName}
              </h2>
              {nitFormatted && (
                <p className="text-xs font-semibold text-slate-700">
                  {nitFormatted}
                  {company?.taxRegime ? ` · ${company.taxRegime}` : ""}
                </p>
              )}
              {locationLine && (
                <p className="text-xs text-slate-600">{locationLine}</p>
              )}
              {contactLine && (
                <p className="text-xs text-slate-600">{contactLine}</p>
              )}
            </div>
          </div>

          <div className="text-right">
            <p className="text-sm font-extrabold uppercase tracking-wide text-slate-900">
              {title}
            </p>
            {documentCode && (
              <p className="pdf-accent text-xs font-bold text-vinotinto-800">
                {documentCode}
              </p>
            )}
            {subtitle && <p className="mt-0.5 text-xs text-slate-600">{subtitle}</p>}
          </div>
        </div>

        {/* Contenido principal del documento */}
        <div className="space-y-4 text-sm text-slate-900">{children}</div>

        {/* Pie de página configurable */}
        {company?.pdfFooterNote && (
          <div className="pdf-avoid-break mt-6 border-t border-slate-200 pt-3 text-center text-xs text-slate-600">
            {company.pdfFooterNote}
          </div>
        )}
      </div>
    </div>
  );
}
