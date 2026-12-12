-- Feature F-002 (oftal_react): Gestión independiente de vendedores activos/inactivos.
--
-- Los vendedores de tienda son independientes de las cuentas de usuario (`perfiles`):
-- pueden compartir una cuenta para registrar ventas, y perfiles administrativos no venden.
-- Esta migración agrega `activo` a `public.vendedores`, agrega el módulo `sellers` al control
-- dinámico de permisos (`rol_modulo_permisos`), y crea RPCs auditadas para crear/editar/activar
-- o desactivar vendedores sin alterar ventas históricas.
--
-- Rollback completo disponible en `20261207180000_vendedores_activo.rollback.sql`.
-- Re-ejecutable (idempotente).

-- ============================================================ 1. Columna `activo` en `vendedores`

alter table public.vendedores
  add column if not exists activo boolean not null default true;

create index if not exists vendedores_org_activo_idx
  on public.vendedores (organizacion_id, activo);

-- ============================================================ 2. Registrar módulo `sellers` en permisos por rol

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
    'sellers',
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
      'sellers',
      'branches',
      'audit_logs'
    );
  end if;

  return false;
end;
$$;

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
    'sellers',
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

-- ============================================================ 3. RPCs de administración de vendedores

create or replace function public.crear_vendedor(
  p_nombre text,
  p_organizacion uuid default null
) returns bigint
language plpgsql
security definer
set search_path to 'public', 'auth', 'pg_temp'
as $$
declare
  v_uid    uuid := auth.uid();
  v_rol    text;
  v_mi     uuid;
  v_org    uuid;
  v_nombre text := btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g'));
  v_id     bigint;
  v_email  text;
begin
  if v_uid is null then
    raise exception 'Sesión requerida' using errcode = '28000';
  end if;

  select rol, organizacion_id into v_rol, v_mi from public.perfiles where id = v_uid;
  if not public.rol_tiene_modulo(v_mi, v_rol, 'sellers') then
    raise exception 'No tienes permiso para administrar vendedores' using errcode = '42501';
  end if;

  if v_nombre = '' then
    raise exception 'El nombre del vendedor es obligatorio' using errcode = '22023';
  end if;
  if length(v_nombre) > 80 then
    raise exception 'El nombre no puede pasar de 80 caracteres' using errcode = '22023';
  end if;

  v_org := coalesce(p_organizacion, v_mi);
  if v_rol <> 'megadmin' and v_org is distinct from v_mi then
    raise exception 'Solo puedes administrar vendedores de tu empresa' using errcode = '42501';
  end if;

  if not exists (select 1 from public.organizaciones where id = v_org) then
    raise exception 'Empresa no encontrada' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.vendedores
     where organizacion_id = v_org
       and lower(btrim(nombre)) = lower(v_nombre)
  ) then
    raise exception 'Ya existe un vendedor con ese nombre en esta empresa' using errcode = '23505';
  end if;

  insert into public.vendedores (organizacion_id, nombre, activo)
  values (v_org, v_nombre, true)
  returning id into v_id;

  select email into v_email from auth.users where id = v_uid;
  insert into public.audit_logs (action, entity, entity_id, user_email, detail, organizacion_id)
  values (
    'create_seller',
    'vendedores',
    v_id::text,
    coalesce(v_email, v_uid::text),
    jsonb_build_object('nombre', v_nombre),
    v_org
  );

  return v_id;
end;
$$;

create or replace function public.editar_vendedor(
  p_id bigint,
  p_nombre text default null,
  p_activo boolean default null
) returns void
language plpgsql
security definer
set search_path to 'public', 'auth', 'pg_temp'
as $$
declare
  v_uid     uuid := auth.uid();
  v_rol     text;
  v_mi      uuid;
  v_vend    public.vendedores%rowtype;
  v_nuevo   text;
  v_email   text;
  v_detalle jsonb := '{}'::jsonb;
begin
  if v_uid is null then
    raise exception 'Sesión requerida' using errcode = '28000';
  end if;

  select rol, organizacion_id into v_rol, v_mi from public.perfiles where id = v_uid;
  if not public.rol_tiene_modulo(v_mi, v_rol, 'sellers') then
    raise exception 'No tienes permiso para administrar vendedores' using errcode = '42501';
  end if;

  select * into v_vend from public.vendedores where id = p_id for update;
  if not found or (v_rol <> 'megadmin' and v_vend.organizacion_id is distinct from v_mi) then
    raise exception 'Vendedor no encontrado' using errcode = '22023';
  end if;

  if p_activo is not null and p_activo is distinct from v_vend.activo then
    update public.vendedores set activo = p_activo where id = v_vend.id;
    v_detalle := v_detalle || jsonb_build_object('activo', p_activo);
  end if;

  if p_nombre is not null then
    v_nuevo := btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g'));
    if v_nuevo = '' then
      raise exception 'El nombre del vendedor es obligatorio' using errcode = '22023';
    end if;
    if length(v_nuevo) > 80 then
      raise exception 'El nombre no puede pasar de 80 caracteres' using errcode = '22023';
    end if;

    if v_nuevo is distinct from v_vend.nombre then
      if exists (
        select 1 from public.vendedores
         where organizacion_id = v_vend.organizacion_id
           and id <> v_vend.id
           and lower(btrim(nombre)) = lower(v_nuevo)
      ) then
        raise exception 'Ya existe un vendedor con ese nombre en esta empresa' using errcode = '23505';
      end if;

      update public.vendedores set nombre = v_nuevo where id = v_vend.id;
      v_detalle := v_detalle || jsonb_build_object('nombre_anterior', v_vend.nombre, 'nombre', v_nuevo);
    end if;
  end if;

  if v_detalle <> '{}'::jsonb then
    select email into v_email from auth.users where id = v_uid;
    insert into public.audit_logs (action, entity, entity_id, user_email, detail, organizacion_id)
    values (
      'update_seller',
      'vendedores',
      v_vend.id::text,
      coalesce(v_email, v_uid::text),
      v_detalle,
      v_vend.organizacion_id
    );
  end if;
end;
$$;

revoke all on function public.crear_vendedor(text, uuid) from public, anon;
revoke all on function public.editar_vendedor(bigint, text, boolean) from public, anon;
grant execute on function public.crear_vendedor(text, uuid) to authenticated;
grant execute on function public.editar_vendedor(bigint, text, boolean) to authenticated;
