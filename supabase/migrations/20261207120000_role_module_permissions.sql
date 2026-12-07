-- Feature F-001 (oftal_react): Permisos dinámicos de acceso a módulos por rol y organización.
--
-- Permite que `megadmin` active o desactive módulos para `vendedor`, `supervisor` y `admin`
-- de forma independiente por empresa (`organizacion_id`). `megadmin` conserva siempre acceso
-- completo a todos los módulos (incluyendo Usuarios y Permisos por rol).
--
-- Diseño aditivo y seguro:
-- - Si no existe fila en `rol_modulo_permisos` para `(organizacion_id, rol, modulo)`,
--   `rol_tiene_modulo()` cae al permiso por defecto original de ese rol.
-- - Las escrituras pasan exclusivamente por RPCs `SECURITY DEFINER` que validan `es_megadmin()`
--   y dejan rastro en `audit_logs`.
-- - Las RPCs existentes que antes chequeaban `rol` fijo pasan a consultar `rol_tiene_modulo()`
--   para que el servidor también honre los permisos personalizados (tanto restricciones como
--   accesos otorgados).
--
-- Re-ejecutable (idempotente).

-- ============================================================ 1. Tabla y RLS

create table if not exists public.rol_modulo_permisos (
  organizacion_id uuid not null references public.organizaciones(id) on delete cascade,
  rol text not null check (rol in ('vendedor', 'supervisor', 'admin')),
  modulo text not null check (modulo in (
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
  )),
  habilitado boolean not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id),
  primary key (organizacion_id, rol, modulo)
);

create index if not exists rol_modulo_permisos_org_rol_idx
  on public.rol_modulo_permisos (organizacion_id, rol);

alter table public.rol_modulo_permisos enable row level security;

revoke all on public.rol_modulo_permisos from public, anon, authenticated;
grant select on public.rol_modulo_permisos to authenticated;

drop policy if exists "ver permisos de modulos de mi organizacion" on public.rol_modulo_permisos;
create policy "ver permisos de modulos de mi organizacion"
  on public.rol_modulo_permisos
  for select
  to authenticated
  using (
    organizacion_id = (select public.mi_organizacion())
    or (select public.es_megadmin())
  );

-- ============================================================ 2. Función de evaluación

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
    select habilitado
      into v_override
      from public.rol_modulo_permisos
     where organizacion_id = p_org
       and rol = p_rol
       and modulo = p_modulo;

    if found then
      return v_override;
    end if;
  end if;

  -- Permisos por defecto (equivalentes a la jerarquía original).
  if p_rol = 'vendedor' then
    return p_modulo in (
      'dashboard',
      'search_patient',
      'sell',
      'sales_history',
      'expenses',
      'appearance'
    );
  elsif p_rol = 'supervisor' then
    return p_modulo in (
      'dashboard',
      'search_patient',
      'sell',
      'sales_history',
      'expenses',
      'appearance',
      'payments_report',
      'features'
    );
  elsif p_rol = 'admin' then
    return p_modulo in (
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
    );
  end if;

  return false;
end;
$$;

revoke all on function public.rol_tiene_modulo(uuid, text, text) from public, anon;
grant execute on function public.rol_tiene_modulo(uuid, text, text) to authenticated;

-- ============================================================ 3. RPCs de administración (solo megadmin)

create or replace function public.set_role_module_permission(
  p_organizacion_id uuid,
  p_rol text,
  p_modulo text,
  p_habilitado boolean
) returns void
language plpgsql
security definer
set search_path to 'public', 'auth', 'pg_temp'
as $$
declare
  v_uid   uuid := auth.uid();
  v_email text;
begin
  if v_uid is null then
    raise exception 'Sesión requerida' using errcode = '28000';
  end if;

  if not public.es_megadmin() then
    raise exception 'Solo megadmin puede configurar permisos por rol' using errcode = '42501';
  end if;

  if p_organizacion_id is null or not exists (
    select 1 from public.organizaciones where id = p_organizacion_id
  ) then
    raise exception 'Empresa no encontrada' using errcode = '22023';
  end if;

  if p_rol not in ('vendedor', 'supervisor', 'admin') then
    raise exception 'Rol inválido' using errcode = '22023';
  end if;

  if p_modulo not in (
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
  ) then
    raise exception 'Módulo inválido' using errcode = '22023';
  end if;

  insert into public.rol_modulo_permisos (
    organizacion_id,
    rol,
    modulo,
    habilitado,
    updated_at,
    updated_by
  )
  values (
    p_organizacion_id,
    p_rol,
    p_modulo,
    coalesce(p_habilitado, false),
    now(),
    v_uid
  )
  on conflict (organizacion_id, rol, modulo) do update
    set habilitado = excluded.habilitado,
        updated_at = now(),
        updated_by = v_uid;

  select email into v_email from auth.users where id = v_uid;

  insert into public.audit_logs (action, entity, entity_id, user_email, detail, organizacion_id)
  values (
    'set_role_module_permission',
    'rol_modulo_permisos',
    p_rol || ':' || p_modulo,
    coalesce(v_email, v_uid::text),
    jsonb_build_object('rol', p_rol, 'modulo', p_modulo, 'habilitado', coalesce(p_habilitado, false)),
    p_organizacion_id
  );
end;
$$;

revoke all on function public.set_role_module_permission(uuid, text, text, boolean) from public, anon;
grant execute on function public.set_role_module_permission(uuid, text, text, boolean) to authenticated;

create or replace function public.reset_role_module_permissions(
  p_organizacion_id uuid
) returns void
language plpgsql
security definer
set search_path to 'public', 'auth', 'pg_temp'
as $$
declare
  v_uid   uuid := auth.uid();
  v_email text;
begin
  if v_uid is null then
    raise exception 'Sesión requerida' using errcode = '28000';
  end if;

  if not public.es_megadmin() then
    raise exception 'Solo megadmin puede restablecer permisos por rol' using errcode = '42501';
  end if;

  if p_organizacion_id is null or not exists (
    select 1 from public.organizaciones where id = p_organizacion_id
  ) then
    raise exception 'Empresa no encontrada' using errcode = '22023';
  end if;

  delete from public.rol_modulo_permisos
   where organizacion_id = p_organizacion_id;

  select email into v_email from auth.users where id = v_uid;

  insert into public.audit_logs (action, entity, entity_id, user_email, detail, organizacion_id)
  values (
    'reset_role_module_permissions',
    'rol_modulo_permisos',
    p_organizacion_id::text,
    coalesce(v_email, v_uid::text),
    jsonb_build_object('reset', true),
    p_organizacion_id
  );
end;
$$;

revoke all on function public.reset_role_module_permissions(uuid) from public, anon;
grant execute on function public.reset_role_module_permissions(uuid) to authenticated;

-- ============================================================ 4. Sincronizar RPCs existentes con rol_tiene_modulo

-- 4a. payments_report (módulo: payments_report)
create or replace function public.payments_report(p_from date, p_to date, p_branch text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'auth', 'pg_temp'
as $$
declare
  v_uid    uuid := auth.uid();
  v_role   text;
  v_branch text;
  v_org    uuid;
  v_filter text;
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'Sesión requerida' using errcode = '28000';
  end if;
  if p_from is null or p_to is null or p_from > p_to then
    raise exception 'Rango de fechas inválido' using errcode = '22023';
  end if;

  select rol, sucursal, organizacion_id into v_role, v_branch, v_org from public.perfiles where id = v_uid;
  if v_role is null then
    raise exception 'Perfil no encontrado' using errcode = '28000';
  end if;
  if not public.rol_tiene_modulo(v_org, v_role, 'payments_report') then
    raise exception 'No tienes permiso para ver el reporte de ingresos y egresos' using errcode = '42501';
  end if;

  -- vendedor/supervisor: siempre su propia sucursal. admin/megadmin: la que pidan o todas.
  v_filter := case when v_role in ('admin', 'megadmin') then nullif(btrim(p_branch), '') else v_branch end;

  select jsonb_build_object(
    'branch', v_filter,
    'payments', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id,
        'sale_id', p.id_remision,
        'amount', p.monto,
        'date', p.fecha_pago,
        'payment_method', p.metodo_pago,
        'notes', p.notas,
        'type', coalesce(p.tipo_pago, 'abono_saldo'),
        'registered_by', pr.nombre,
        'patient_name', s.paciente_nombre,
        'folio', s.folio,
        'branch', s.sucursal,
        'sale_total', s.total_con_descuento,
        'sale_rest', s.resta
      ) order by p.fecha_pago desc), '[]'::jsonb)
      from public.pagos p
      join public.ventas s on s.id = p.id_remision
      left join public.perfiles pr on pr.id = p.registrado_por
      where p.fecha_pago between p_from and p_to
        and (v_filter is null or s.sucursal = v_filter)
        and (v_role = 'megadmin' or s.organizacion_id = v_org)
    ),
    'expenses', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', e.id,
        'date', e.fecha,
        'category_id', e.categoria_id,
        'category_name', c.nombre,
        'category_color', c.color,
        'description', e.descripcion,
        'amount', e.monto,
        'payment_method', e.metodo_pago,
        'receipt', e.comprobante,
        'branch', e.sucursal,
        'registered_by', e.registrado_por,
        'notes', e.notas
      ) order by e.fecha desc), '[]'::jsonb)
      from public.egresos e
      left join public.categorias_egresos c on c.id = e.categoria_id
      where e.fecha between p_from and p_to
        and (v_filter is null or e.sucursal = v_filter)
        and (v_role = 'megadmin' or e.organizacion_id = v_org)
    )
  ) into v_result;

  return v_result;
end;
$$;

-- 4b. sales_by_seller_summary / sales_by_seller_detail (módulo: sales_by_seller, SECURITY INVOKER)
create or replace function public.sales_by_seller_summary(
  p_from date,
  p_to date,
  p_branch text default null
) returns jsonb
language plpgsql
stable
security invoker
set search_path to 'public', 'auth', 'pg_temp'
as $$
declare
  v_uid    uuid := auth.uid();
  v_role   text;
  v_org    uuid;
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'Sesión requerida' using errcode = '28000';
  end if;
  if p_from is null or p_to is null or p_from > p_to then
    raise exception 'Rango de fechas inválido' using errcode = '22023';
  end if;

  select rol, organizacion_id into v_role, v_org from public.perfiles where id = v_uid;
  if v_role is null then
    raise exception 'Perfil no encontrado' using errcode = '28000';
  end if;
  if not public.rol_tiene_modulo(v_org, v_role, 'sales_by_seller') then
    raise exception 'No tienes permiso para ver ventas por vendedor' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'name', name,
    'sales_count', sales_count,
    'total', total,
    'account', account,
    'rest', rest
  ) order by total desc), '[]'::jsonb)
  into v_result
  from (
    select
      coalesce(nullif(initcap(btrim(autor_nombre)), ''), 'Sin vendedor') as name,
      count(*) as sales_count,
      sum(coalesce(total_con_descuento, total, 0)) as total,
      sum(coalesce(a_cuenta, 0)) as account,
      sum(coalesce(resta, greatest(coalesce(total_con_descuento, total, 0) - coalesce(a_cuenta, 0), 0))) as rest
    from public.ventas
    where fecha_actualizada between p_from and p_to
      and (p_branch is null or sucursal = p_branch)
    group by 1
  ) agg;

  return jsonb_build_object('sellers', v_result);
end;
$$;

create or replace function public.sales_by_seller_detail(
  p_from date,
  p_to date,
  p_seller_name text,
  p_branch text default null,
  p_page int default 1,
  p_page_size int default 25
) returns jsonb
language plpgsql
stable
security invoker
set search_path to 'public', 'auth', 'pg_temp'
as $$
declare
  v_uid         uuid := auth.uid();
  v_role        text;
  v_org         uuid;
  v_total_count int;
  v_total       numeric;
  v_account     numeric;
  v_rest        numeric;
  v_sales       jsonb;
begin
  if v_uid is null then
    raise exception 'Sesión requerida' using errcode = '28000';
  end if;
  if p_from is null or p_to is null or p_from > p_to then
    raise exception 'Rango de fechas inválido' using errcode = '22023';
  end if;
  if p_seller_name is null or btrim(p_seller_name) = '' then
    raise exception 'Vendedor requerido' using errcode = '22023';
  end if;
  if p_page is null or p_page < 1 then p_page := 1; end if;
  if p_page_size is null or p_page_size < 1 then p_page_size := 25; end if;

  select rol, organizacion_id into v_role, v_org from public.perfiles where id = v_uid;
  if v_role is null then
    raise exception 'Perfil no encontrado' using errcode = '28000';
  end if;
  if not public.rol_tiene_modulo(v_org, v_role, 'sales_by_seller') then
    raise exception 'No tienes permiso para ver ventas por vendedor' using errcode = '42501';
  end if;

  select
    count(*),
    sum(coalesce(total_con_descuento, total, 0)),
    sum(coalesce(a_cuenta, 0)),
    sum(coalesce(resta, greatest(coalesce(total_con_descuento, total, 0) - coalesce(a_cuenta, 0), 0)))
  into v_total_count, v_total, v_account, v_rest
  from public.ventas
  where fecha_actualizada between p_from and p_to
    and (p_branch is null or sucursal = p_branch)
    and coalesce(nullif(initcap(btrim(autor_nombre)), ''), 'Sin vendedor') = p_seller_name;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id,
    'folio', folio,
    'branch', sucursal,
    'date', fecha_actualizada,
    'patient_name', paciente_nombre,
    'patient_id', paciente_id::text,
    'seller_name', autor_nombre,
    'total', total,
    'discount', descuento,
    'total_with_discount', total_con_descuento,
    'account', a_cuenta,
    'rest', resta
  ) order by fecha_actualizada desc), '[]'::jsonb)
  into v_sales
  from (
    select *
    from public.ventas
    where fecha_actualizada between p_from and p_to
      and (p_branch is null or sucursal = p_branch)
      and coalesce(nullif(initcap(btrim(autor_nombre)), ''), 'Sin vendedor') = p_seller_name
    order by fecha_actualizada desc, id desc
    limit p_page_size
    offset (p_page - 1) * p_page_size
  ) page_rows;

  return jsonb_build_object(
    'total_count', v_total_count,
    'total', coalesce(v_total, 0),
    'account', coalesce(v_account, 0),
    'rest', coalesce(v_rest, 0),
    'sales', v_sales
  );
end;
$$;

-- 4c. Funcionalidades: list_team_vendors, set_vendor_change_date_permission, set_branch_discount_auth (módulo: features)
create or replace function public.list_team_vendors()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'auth', 'pg_temp'
as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_branch text;
  v_org uuid;
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'Sesión requerida' using errcode = '28000';
  end if;

  select rol, sucursal, organizacion_id into v_role, v_branch, v_org from public.perfiles where id = v_uid;

  if v_role is null then
    raise exception 'Perfil no encontrado' using errcode = '28000';
  end if;

  if not public.rol_tiene_modulo(v_org, v_role, 'features') then
    raise exception 'No tienes permiso para gestionar funcionalidades' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', p.id,
           'nombre', p.nombre,
           'sucursal', p.sucursal,
           'puedeCambiarFecha', p.puede_cambiar_fecha
         ) order by p.sucursal, p.nombre), '[]'::jsonb)
  into v_result
  from public.perfiles p
  where p.rol = 'vendedor'
    and (v_role = 'megadmin' or p.organizacion_id = v_org)
    and (v_role in ('admin', 'megadmin') or p.sucursal = v_branch);

  return v_result;
end;
$$;

create or replace function public.set_vendor_change_date_permission(p_vendor_id uuid, p_value boolean)
returns void
language plpgsql
security definer
set search_path to 'public', 'auth', 'pg_temp'
as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_branch text;
  v_org uuid;
  v_vendor_rol text;
  v_vendor_branch text;
  v_vendor_org uuid;
  v_email text;
begin
  if v_uid is null then
    raise exception 'Sesión requerida' using errcode = '28000';
  end if;

  select rol, sucursal, organizacion_id into v_role, v_branch, v_org from public.perfiles where id = v_uid;

  if not public.rol_tiene_modulo(v_org, v_role, 'features') then
    raise exception 'No tienes permiso para gestionar funcionalidades' using errcode = '42501';
  end if;

  select rol, sucursal, organizacion_id into v_vendor_rol, v_vendor_branch, v_vendor_org
  from public.perfiles where id = p_vendor_id;

  if v_vendor_rol is null then
    raise exception 'Usuario no encontrado' using errcode = '28000';
  end if;

  if v_role <> 'megadmin' and v_vendor_org is distinct from v_org then
    raise exception 'Usuario no encontrado' using errcode = '28000';
  end if;

  if v_vendor_rol <> 'vendedor' then
    raise exception 'Solo se puede otorgar a vendedores' using errcode = '42501';
  end if;

  if v_role not in ('admin', 'megadmin') and v_vendor_branch <> v_branch then
    raise exception 'Solo puedes administrar vendedores de tu sucursal' using errcode = '42501';
  end if;

  update public.perfiles set puede_cambiar_fecha = p_value where id = p_vendor_id;

  select email into v_email from auth.users where id = v_uid;

  insert into public.audit_logs (action, entity, entity_id, user_email, detail, organizacion_id)
  values (
    'set_change_date_permission',
    'perfiles',
    p_vendor_id::text,
    coalesce(v_email, v_uid::text),
    jsonb_build_object('value', p_value),
    v_org
  );
end;
$$;

create or replace function public.set_branch_discount_auth(p_sucursal text, p_value boolean)
returns void
language plpgsql
security definer
set search_path to 'public', 'auth', 'pg_temp'
as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_branch text;
  v_org uuid;
  v_email text;
begin
  if v_uid is null then
    raise exception 'Sesión requerida' using errcode = '28000';
  end if;

  select rol, sucursal, organizacion_id into v_role, v_branch, v_org from public.perfiles where id = v_uid;

  if not public.rol_tiene_modulo(v_org, v_role, 'features') then
    raise exception 'No tienes permiso para gestionar funcionalidades' using errcode = '42501';
  end if;

  if p_sucursal is null or btrim(p_sucursal) = '' then
    raise exception 'Sucursal requerida' using errcode = '22023';
  end if;

  if v_role not in ('admin', 'megadmin') and p_sucursal <> v_branch then
    raise exception 'Solo puedes administrar tu propia sucursal' using errcode = '42501';
  end if;

  if not exists (select 1 from public.sucursales s where s.organizacion_id = v_org and s.nombre = p_sucursal) then
    raise exception 'Sucursal no encontrada' using errcode = '22023';
  end if;

  insert into public.sucursal_config (organizacion_id, sucursal, descuento_requiere_autorizacion, updated_at)
  values (v_org, p_sucursal, p_value, now())
  on conflict (organizacion_id, sucursal) do update
    set descuento_requiere_autorizacion = excluded.descuento_requiere_autorizacion,
        updated_at = now();

  select email into v_email from auth.users where id = v_uid;

  insert into public.audit_logs (action, entity, entity_id, user_email, detail, organizacion_id)
  values (
    'set_branch_discount_auth',
    'sucursal_config',
    p_sucursal,
    coalesce(v_email, v_uid::text),
    jsonb_build_object('value', p_value),
    v_org
  );
end;
$$;

-- 4d. Sucursales: crear_sucursal y editar_sucursal (módulo: branches)
create or replace function public.crear_sucursal(p_nombre text, p_organizacion uuid default null)
returns bigint
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_uid   uuid := auth.uid();
  v_rol   text;
  v_mi    uuid;
  v_org   uuid;
  v_nom   text := public._nombre_sucursal(p_nombre);
  v_id    bigint;
  v_email text;
begin
  if v_uid is null then
    raise exception 'Sesión requerida' using errcode = '28000';
  end if;
  select rol, organizacion_id into v_rol, v_mi from public.perfiles where id = v_uid;
  if not public.rol_tiene_modulo(v_mi, v_rol, 'branches') then
    raise exception 'No tienes permiso para administrar sucursales' using errcode = '42501';
  end if;

  v_org := coalesce(p_organizacion, v_mi);
  if v_rol <> 'megadmin' and v_org is distinct from v_mi then
    raise exception 'Solo puedes administrar tu empresa' using errcode = '42501';
  end if;
  if not exists (select 1 from public.organizaciones where id = v_org) then
    raise exception 'Empresa no encontrada' using errcode = '22023';
  end if;
  if exists (select 1 from public.sucursales where organizacion_id = v_org and nombre = v_nom) then
    raise exception 'Ya existe una sucursal con ese nombre' using errcode = '23505';
  end if;

  insert into public.sucursales (organizacion_id, nombre) values (v_org, v_nom) returning id into v_id;

  select email into v_email from auth.users where id = v_uid;
  insert into public.audit_logs (action, entity, entity_id, user_email, detail, organizacion_id)
  values ('create_branch', 'sucursales', v_id::text, coalesce(v_email, v_uid::text),
          jsonb_build_object('nombre', v_nom), v_org);
  return v_id;
end;
$$;

create or replace function public.editar_sucursal(
  p_id bigint,
  p_nombre text default null,
  p_activa boolean default null
)
returns void
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_uid     uuid := auth.uid();
  v_rol     text;
  v_mi      uuid;
  v_suc     public.sucursales%rowtype;
  v_nuevo   text;
  v_email   text;
  v_detalle jsonb := '{}'::jsonb;
begin
  if v_uid is null then
    raise exception 'Sesión requerida' using errcode = '28000';
  end if;
  select rol, organizacion_id into v_rol, v_mi from public.perfiles where id = v_uid;
  if not public.rol_tiene_modulo(v_mi, v_rol, 'branches') then
    raise exception 'No tienes permiso para administrar sucursales' using errcode = '42501';
  end if;

  select * into v_suc from public.sucursales where id = p_id for update;
  if not found or (v_rol <> 'megadmin' and v_suc.organizacion_id is distinct from v_mi) then
    raise exception 'Sucursal no encontrada' using errcode = '22023';
  end if;

  if p_activa is not null and p_activa is distinct from v_suc.activa then
    if p_activa = false and not exists (
      select 1 from public.sucursales
      where organizacion_id = v_suc.organizacion_id and activa and id <> v_suc.id
    ) then
      raise exception 'La empresa debe tener al menos una sucursal abierta' using errcode = '22023';
    end if;
    update public.sucursales set activa = p_activa where id = v_suc.id;
    v_detalle := v_detalle || jsonb_build_object('activa', p_activa);
  end if;

  if p_nombre is not null then
    v_nuevo := public._nombre_sucursal(p_nombre);
    if v_nuevo <> v_suc.nombre then
      if exists (select 1 from public.sucursales
                 where organizacion_id = v_suc.organizacion_id and nombre = v_nuevo) then
        raise exception 'Ya existe una sucursal con ese nombre' using errcode = '23505';
      end if;

      alter table public.pacientes disable trigger user;
      alter table public.revisiones disable trigger user;
      alter table public.ventas disable trigger user;

      update public.sucursales set nombre = v_nuevo where id = v_suc.id;
      update public.pacientes  set sucursal = v_nuevo where organizacion_id = v_suc.organizacion_id and sucursal = v_suc.nombre;
      update public.revisiones set sucursal = v_nuevo where organizacion_id = v_suc.organizacion_id and sucursal = v_suc.nombre;
      update public.ventas     set sucursal = v_nuevo where organizacion_id = v_suc.organizacion_id and sucursal = v_suc.nombre;
      update public.egresos    set sucursal = v_nuevo where organizacion_id = v_suc.organizacion_id and sucursal = v_suc.nombre;
      update public.armazones  set sucursal = v_nuevo where organizacion_id = v_suc.organizacion_id and sucursal = v_suc.nombre;
      update public.perfiles   set sucursal = v_nuevo where organizacion_id = v_suc.organizacion_id and sucursal = v_suc.nombre;
      update public.sucursal_config set sucursal = v_nuevo where organizacion_id = v_suc.organizacion_id and sucursal = v_suc.nombre;

      alter table public.pacientes enable trigger user;
      alter table public.revisiones enable trigger user;
      alter table public.ventas enable trigger user;

      v_detalle := v_detalle || jsonb_build_object('nombre_anterior', v_suc.nombre, 'nombre', v_nuevo);
    end if;
  end if;

  if v_detalle <> '{}'::jsonb then
    select email into v_email from auth.users where id = v_uid;
    insert into public.audit_logs (action, entity, entity_id, user_email, detail, organizacion_id)
    values ('update_branch', 'sucursales', v_suc.id::text, coalesce(v_email, v_uid::text),
            v_detalle, v_suc.organizacion_id);
  end if;
end;
$$;
