-- =========================================================================
-- PALVETI - Habilitación de Row Level Security (RLS) en Supabase
-- Ejecutar en el SQL Editor de Supabase inmediatamente después de `prisma db push`
--
-- Política de seguridad:
-- Al habilitar RLS sin crear políticas permisivas para los roles públicos
-- `anon` y `authenticated`, la Data API pública (PostgREST) bloquea por defecto
-- cualquier lectura o escritura directa desde clientes externos.
-- El backend Next.js conectado mediante Prisma (rol postgres/service) mantiene
-- acceso seguro validando sesión JWT HTTP-Only + RBAC en cada Route Handler.
-- =========================================================================

ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.company_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.recipe_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.production_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.production_batch_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.production_ingredient_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.fermentation_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.financial_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.calendar_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.maintenance_records ENABLE ROW LEVEL SECURITY;

-- Revocar permisos por defecto de los roles expuestos en PostgREST (defensa en profundidad)
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
