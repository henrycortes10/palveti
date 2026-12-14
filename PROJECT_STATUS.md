# PALVETI — Estado del Proyecto

Plataforma web de control artesanal para panadería de masa madre (**PALVETI**), diseñada bajo estándares SaaS modernos para Colombia (`COP $`, formato `es-CO`, soporte RUT/NIT DIAN).

## Stack Tecnológico
- **Lenguaje:** TypeScript estricto (`npx tsc --noEmit` en 0 errores)
- **Framework:** Next.js 15 (App Router + Route Handlers) + React 19
- **Estilos:** Tailwind CSS 3.4 (Tema Claro Vinotinto + Tema Oscuro Cyber-Neón) + `lucide-react`
- **Base de Datos:** PostgreSQL en Supabase + Prisma ORM 6 (`DATABASE_URL` puerto 6543 + `DIRECT_URL` puerto 5432) + RLS en todas las tablas públicas
- **Autenticación y Seguridad:** `bcryptjs` + `jose` JWT en cookie HTTP-Only, RBAC (`ADMIN`, `BAKER`, `VIEWER`) y `AuditLog`
- **Utilidades y Pruebas:** `zod`, `date-fns` (`es`), `xlsx`, `vitest`

## Checklist de Avance

- [x] Diseño del esquema de base de datos y estructura de carpetas aprobados
- [x] Fase 1: Inicialización de proyecto, Prisma 6, RLS y motor de negocio con pruebas unitarias (`vitest`: 10/10 OK)
- [x] Fase 2: API Backend completa con validación Zod, JWT HTTP-Only, RBAC y AuditLog
- [x] Fase 3: Sistema de diseño Dual (Claro Vinotinto / Oscuro Cyber-Neón), Layout, `SmartTable` y sistema PDF
- [x] Fase 4: Vistas funcionales de todos los módulos + Modo Cocina + exportación PDF/Excel
- [x] Fase 5: Verificación de TypeScript (`npx tsc --noEmit` = 0 errores), pruebas unitarias y build de producción
- [ ] Fase 6: Conectar `.env` con Supabase, ejecutar `prisma db push` + `enable-rls.sql` + `db:seed` y subir a GitHub (`Palveti`)

## Registro de Decisiones Clave
1. **Color principal (Modo Claro):** Vinotinto (`#7A1C33` / escala `vinotinto-*`) sobre fondo `bg-slate-50`, tarjetas blancas y tipografía `slate-900`.
2. **Modo Oscuro:** Cyber-Neón encapsulado en `@media screen` (nunca afecta la impresión PDF en hoja blanca), con selector en Header y Login persistido en `localStorage` sin parpadeo al recargar.
3. **Ruta local:** `c:\Users\USER\Desktop\palvetti`.
4. **Repositorio GitHub destino:** `Palveti` (reinicio limpio desde cero).
