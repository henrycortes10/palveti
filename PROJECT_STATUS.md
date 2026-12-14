# PALVETI — Estado del Proyecto

Plataforma web de control artesanal para panadería de masa madre (**PALVETI**), diseñada bajo estándares SaaS modernos para Colombia (`COP $`, formato `es-CO`, soporte RUT/NIT DIAN).

## Stack Tecnológico
- **Lenguaje:** TypeScript estricto (`npx tsc --noEmit` en 0 errores)
- **Framework:** Next.js 15 (App Router + Route Handlers) + React 19
- **Estilos:** Tailwind CSS 3.4 (Tema Claro Vinotinto + Tema Oscuro Cyber-Neón) + `lucide-react`
- **Base de Datos:** PostgreSQL en Supabase (`PALVETI` / `arjvoobdxotfkecxscoh`, región `us-east-1`) + Prisma ORM 6 (`DATABASE_URL` puerto 6543 + `DIRECT_URL` puerto 5432) + RLS habilitado en las 15 tablas públicas
- **Autenticación y Seguridad:** `bcryptjs` + `jose` JWT en cookie HTTP-Only, RBAC (`ADMIN`, `BAKER`, `VIEWER`) y `AuditLog`
- **Utilidades y Pruebas:** `zod`, `date-fns` (`es`), `xlsx`, `vitest`

## Checklist de Avance

- [x] Diseño del esquema de base de datos y estructura de carpetas aprobados
- [x] Fase 1: Inicialización de proyecto, Prisma 6, RLS y motor de negocio con pruebas unitarias (`vitest`: 10/10 OK)
- [x] Fase 2: API Backend completa con validación Zod, JWT HTTP-Only, RBAC y AuditLog
- [x] Fase 3: Sistema de diseño Dual (Claro Vinotinto / Oscuro Cyber-Neón), Layout, `SmartTable` y sistema PDF
- [x] Fase 4: Vistas funcionales de todos los módulos + Modo Cocina + exportación PDF/Excel
- [x] Fase 5: Verificación de TypeScript (`npx tsc --noEmit` = 0 errores), pruebas unitarias y build de producción
- [x] Fase 6: Proyecto Supabase `PALVETI` creado, 15 tablas sincronizadas, RLS activado (0 alertas críticas/warning), usuario ADMIN creado, `.env` local configurado y proyecto `palveti` creado en Vercel con variables sensibles (`DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`)

## Infraestructura Activa
- **GitHub:** `https://github.com/henrycortes10/palveti.git` (rama `main`)
- **Supabase:** Proyecto `PALVETI` (`arjvoobdxotfkecxscoh`, `us-east-1`, Postgres 17.12, RLS 15/15 tablas)
- **Vercel:** Proyecto `palveti` (`prj_CuWp8gyY7LrMqdayOo9RE8A2vePA`, equipo `Barbas-server`) — listo para vincular conexión OAuth de GitHub en Settings → Git y desplegar automáticamente.
