# Palveti v1 — Copia de Seguridad de la Interfaz Original

Esta carpeta conserva la copia exacta del frontend y configuración visual original de **PALVETI v1** (Tema Claro Vinotinto + Tema Oscuro Cyber-Neón, sidebar fijo tradicional y KPIs con gradientes), respaldada antes de la reestructuración visual v2 (desde el commit `82f3d9a`).

## Contenido respaldado
- `src/` — Todas las páginas, componentes, estilos (`globals.css`), APIs y utilidades de v1.
- `tailwind.config.ts`, `postcss.config.mjs`, `next.config.ts`, `tsconfig.json`, `package.json`.

*(Por seguridad, no se incluyen archivos `.env`, `.vercel`, `node_modules` ni `.next`.)*

## Cómo restaurar la interfaz v1 si deseas volver
1. Copia las carpetas/archivos de estilos y layout deseados desde `Palveti v1/src/` (por ejemplo `src/app/globals.css`, `src/app/layout.tsx`, `src/components/`, `src/app/(auth)/login/page.tsx`, `src/app/(dashboard)/page.tsx`) y `Palveti v1/tailwind.config.ts` sobre la raíz del repositorio.
2. Ejecuta `npm run typecheck` y despliega en Vercel.
