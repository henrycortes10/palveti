# Sesión 01 — Arquitectura, Esquema de Base de Datos y Arranque

- **Fecha:** 2026-12-14
- **Proyecto:** PALVETI (Panadería artesanal de masa madre — Colombia)

## Acuerdos con el propietario del proyecto
1. **Identidad visual:**
   - Modo claro limpio con acento principal **vinotinto** (`#7A1C33`).
   - Modo oscuro **Cyber-Neón** con selector en Header y Login sin parpadeo al recargar.
   - Botones amplios y **Modo Cocina** para lectura clara durante el pesaje y amasado.
2. **Módulos aprobados:**
   - Recetas estandarizadas (porcentajes de panadero + empaques por unidad) y Calculadora dinámica de producción.
   - Costos y Precios automáticos (por gramo/unidad + margen porcentual o fijo en COP).
   - Inventario y Materia Prima con descuento atómico al aprobar producción y alertas configurables de stock mínimo.
   - Gestión de Pedidos y Lotes (preventa) con estados: Registrado, Pagado, En Fermentación, Horneado, Entregado (+ Cancelado) y Directorio de Clientes.
   - Bitácora de Fermentación y Calidad (temperaturas, tiempos en bloque y frío, observaciones y fotos en cuadrícula de 2 columnas para PDF).
   - Reportes y Finanzas básicas (unidades vendidas, costos vs. ventas, ingresos/egresos operativos, exportación a Excel y PDF).
   - Datos de Empresa (membrete PDF configurable + NIT/RUT DIAN), Gestión de Usuarios (RBAC) y Auditoría (`AuditLog`).
3. **Ubicación y GitHub:**
   - Carpeta local: `c:\Users\USER\Desktop\palvetti`.
   - Repositorio GitHub destino: `Palveti` (empezando desde cero).
