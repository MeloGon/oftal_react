-- Rollback completo de `20261207180000_vendedores_activo.sql` (Feature F-002).
-- Revierte la columna `activo`, las RPCs de vendedores y el módulo `sellers`
-- sin tocar ninguna venta histórica ni los registros existentes de `vendedores`.

drop function if exists public.editar_vendedor(bigint, text, boolean);
drop function if exists public.crear_vendedor(text, uuid);

delete from public.rol_modulo_permisos where modulo = 'sellers';

alter table public.rol_modulo_permisos
  drop constraint if exists rol_modulo_permisos_modulo_check;

alter table public.rol_modulo_permisos
  add constraint rol_modulo_permisos_modulo_check check (modulo in (
    'dashboard',
    'search_patient',
    'sell',
    'sales_history',
    'expenses',
    'appearance',
    'resins',
    'mounts',
    'payments_report',
    'sales_by_seller',
    'features',
    'branches',
    'audit_logs'
  ));

create or replace function public.rol_tiene_modulo(
  p_org uuid,
  p_rol text,
  p_modulo text
) returns boolean
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_override boolean;
begin
  if p_rol is null or p_modulo is null then
    return false;
  end if;
  if p_rol = 'megadmin' then
    return true;
  end if;
  if p_rol not in ('vendedor', 'supervisor', 'admin') then
    return false;
  end if;
  if p_org is not null then
    select habilitado into v_override
      from public.rol_modulo_permisos
     where organizacion_id = p_org and rol = p_rol and modulo = p_modulo;
    if found then
      return v_override;
    end if;
  end if;
  if p_rol = 'vendedor' then
    return p_modulo in ('dashboard', 'search_patient', 'sell', 'sales_history', 'expenses', 'appearance');
  elsif p_rol = 'supervisor' then
    return p_modulo in ('dashboard', 'search_patient', 'sell', 'sales_history', 'expenses', 'appearance', 'payments_report', 'features');
  elsif p_rol = 'admin' then
    return p_modulo in ('dashboard', 'search_patient', 'sell', 'sales_history', 'expenses', 'appearance', 'resins', 'mounts', 'payments_report', 'sales_by_seller', 'features', 'branches', 'audit_logs');
  end if;
  return false;
end;
$$;

drop index if exists public.vendedores_org_activo_idx;
alter table public.vendedores drop column if exists activo;
