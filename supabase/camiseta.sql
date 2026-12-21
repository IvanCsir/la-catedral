-- ¿De qué año es la camiseta? (aplicar después de escudo.sql): tabla, envío, rankings del día y de la semana,
-- y el juego suma al ranking general y a los campeones. Mismo esquema que el escudo: un resultado por día,
-- por cuenta (user_id) o, sin cuenta, por navegador (device + apodo).
--
-- Cinco intentos para adivinar la temporada de una camiseta de la Lepra. El servidor no conoce la camiseta del día:
-- recibe en qué intento salió (o si no salió) y las temporadas que probó ('1995-96', '2024', ...).
-- Puntos (semana y general): 10 al primer intento, 8, 6, 4 y 2 al quinto, 0 si no salió (rendirse cuenta como 5 intentos sin acertar).

create table public.camiseta_dia (
  id bigint generated always as identity primary key,
  dia date not null,
  user_id uuid references auth.users on delete cascade,
  device uuid,
  apodo text check (apodo is null or char_length(apodo) between 2 and 20),
  intentos smallint not null check (intentos between 1 and 5),
  ok boolean not null,
  temps text[] not null default '{}' check (cardinality(temps) <= 5),
  created_at timestamptz not null default now(),
  constraint camiseta_dia_quien check ((user_id is not null) <> (device is not null)),
  constraint camiseta_dia_apodo_anon check (user_id is not null or apodo is not null)
);
create unique index camiseta_dia_user on public.camiseta_dia (dia, user_id) where user_id is not null;
create unique index camiseta_dia_device on public.camiseta_dia (dia, device) where device is not null;
create index camiseta_dia_rank on public.camiseta_dia (dia, ok desc, intentos, created_at);
alter table public.camiseta_dia enable row level security;
revoke all on public.camiseta_dia from anon, authenticated;

create function public.camiseta_pts(p_ok boolean, p_intentos int) returns int language sql immutable set search_path = '' as $$
  select case when not p_ok then 0 else (array[10,8,6,4,2])[p_intentos] end
$$;

create function public.camiseta_puesto(p_id bigint) returns json language sql stable security definer set search_path = '' as $$
  with r as (
    select id, rank() over (order by ok desc, intentos, created_at) as puesto
    from public.camiseta_dia where dia = (select dia from public.camiseta_dia where id = p_id)
  )
  select json_build_object('puesto', (select puesto from r where id = p_id), 'total', (select count(*) from r))
$$;

create function public.camiseta_enviar(p_dia date, p_intentos int, p_ok boolean, p_temps text[],
                                     p_device uuid default null, p_apodo text default null)
returns json language plpgsql volatile security definer set search_path = '' as $$
declare a text; v_id bigint;
begin
  if auth.uid() is not null then
    if not exists (select 1 from public.perfiles where user_id = auth.uid()) then raise exception 'sin apodo'; end if;
  else
    if p_device is null then raise exception 'device invalido'; end if;
    a := public.limpiar_apodo(p_apodo);
    if a is null then raise exception 'apodo invalido'; end if;
  end if;
  if p_dia is null or p_dia > public.hoy_ar() or p_dia < public.hoy_ar() - 1 then raise exception 'dia invalido'; end if;
  if p_ok is null or p_intentos is null or p_intentos < 1 or p_intentos > 5 or (not p_ok and p_intentos <> 5)
     or p_temps is null or cardinality(p_temps) > 5
     or exists (select 1 from unnest(p_temps) t where t is null or t !~ '^[0-9]{4}(-[0-9]{2})?$') then raise exception 'resultado invalido'; end if;
  if auth.uid() is not null then
    insert into public.camiseta_dia (dia, user_id, intentos, ok, temps) values (p_dia, auth.uid(), p_intentos, p_ok, p_temps)
    on conflict (dia, user_id) where user_id is not null do nothing;
    select id into v_id from public.camiseta_dia where dia = p_dia and user_id = auth.uid();
  else
    insert into public.camiseta_dia (dia, device, apodo, intentos, ok, temps) values (p_dia, p_device, a, p_intentos, p_ok, p_temps)
    on conflict (dia, device) where device is not null do nothing;
    select id into v_id from public.camiseta_dia where dia = p_dia and device = p_device;
  end if;
  return public.camiseta_puesto(v_id);
end $$;

-- día: primero los que lo sacaron, en menos intentos, por orden de llegada
create function public.camiseta_ranking_dia(p_dia date, p_device uuid default null)
returns table (puesto bigint, apodo text, intentos smallint, ok boolean, cuenta boolean, yo boolean)
language sql stable security definer set search_path = '' as $$
  with r as (
    select rank() over (order by g.ok desc, g.intentos, g.created_at) as puesto, coalesce(p.apodo, g.apodo) as apodo,
           g.intentos, g.ok, g.user_id is not null as cuenta,
           coalesce(g.user_id = auth.uid(), false) or coalesce(g.device = p_device, false) as yo
    from public.camiseta_dia g left join public.perfiles p on p.user_id = g.user_id
    where g.dia = p_dia
  )
  select * from r order by puesto
$$;

-- semana (lunes a domingo, hora argentina)
create function public.camiseta_ranking_semana(p_device uuid default null)
returns table (puesto bigint, apodo text, puntos bigint, aciertos bigint, dias bigint, cuenta boolean, yo boolean)
language sql stable security definer set search_path = '' as $$
  with s as (
    select coalesce(g.user_id::text, g.device::text) as k, min(g.user_id::text)::uuid as user_id,
           (array_agg(g.apodo order by g.created_at desc))[1] as apodo_anon,
           bool_or(coalesce(g.user_id = auth.uid(), false) or coalesce(g.device = p_device, false)) as yo,
           sum(public.camiseta_pts(g.ok, g.intentos)) as puntos, count(*) filter (where g.ok) as aciertos, count(*) as dias
    from public.camiseta_dia g
    where g.dia >= date_trunc('week', public.hoy_ar())::date and g.dia <= public.hoy_ar()
    group by 1
  ), r as (
    select rank() over (order by s.puntos desc, s.aciertos desc, s.dias asc) as puesto, coalesce(p.apodo, s.apodo_anon) as apodo,
           s.puntos, s.aciertos, s.dias, s.user_id is not null as cuenta, s.yo
    from s left join public.perfiles p on p.user_id = s.user_id
  )
  select * from r order by puesto
$$;

create function public.camiseta_resumen_dia(p_dia date) returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'total', count(*),
    'aciertos', count(*) filter (where ok),
    'promedio', round(avg(intentos) filter (where ok), 1)
  ) from public.camiseta_dia where dia = p_dia
$$;

-- ---------- ranking general y campeones: ahora suman también la camiseta ----------
-- cambia el tipo que devuelven, así que se borran y se vuelven a crear (mismo cuerpo que escudo.sql + camiseta)
drop function public.general_ranking_semana(uuid);
drop function public.campeones(uuid);
drop function public.general_puntos_semana(date);
alter table public.campeones_semana add column camiseta int not null default 0;

create function public.general_puntos_semana(p_lunes date)
returns table (k text, uid uuid, device uuid, apodo text, puntos bigint, quien bigint, copa bigint, grilla bigint, anio bigint, escudo bigint, camiseta bigint, dias bigint)
language sql stable security definer set search_path = '' as $$
  with x as (
    select coalesce(q.user_id::text, q.device::text) as k, q.user_id as uid, q.device as dv, q.apodo as ap, q.created_at as t, q.dia as d,
           case when not q.ok then 0 when q.intentos = 1 then 10 when q.intentos = 2 then 8 when q.intentos = 3 then 6
                when q.intentos = 4 then 4 when q.intentos = 5 then 3 else 2 end as pq,
           0 as pc, 0 as pg, 0 as pa, 0 as pe, 0 as pk
    from public.quien_dia q
    where q.dia >= p_lunes and q.dia <= least(p_lunes + 6, public.hoy_ar())
    union all
    select coalesce(c.user_id::text, c.device::text), c.user_id, c.device, c.apodo, c.created_at, c.dia,
           0, (array[0,1,2,3,5,7,10])[c.reach + 1], 0, 0, 0, 0
    from public.copa_dia c
    where c.dia >= p_lunes and c.dia <= least(p_lunes + 6, public.hoy_ar())
    union all
    select coalesce(g.user_id::text, g.device::text), g.user_id, g.device, g.apodo, g.created_at, g.dia,
           0, 0, g.casilleros + (case when g.casilleros = 9 then 1 else 0 end), 0, 0, 0
    from public.grilla_dia g
    where g.dia >= p_lunes and g.dia <= least(p_lunes + 6, public.hoy_ar())
    union all
    select coalesce(a.user_id::text, a.device::text), a.user_id, a.device, a.apodo, a.created_at, a.dia,
           0, 0, 0, case when a.ok then 10 else 0 end, 0, 0
    from public.anio_dia a
    where a.dia >= p_lunes and a.dia <= least(p_lunes + 6, public.hoy_ar())
    union all
    select coalesce(e.user_id::text, e.device::text), e.user_id, e.device, e.apodo, e.created_at, e.dia,
           0, 0, 0, 0, public.escudo_pts(e.ok, e.intentos), 0
    from public.escudo_dia e
    where e.dia >= p_lunes and e.dia <= least(p_lunes + 6, public.hoy_ar())
    union all
    select coalesce(k.user_id::text, k.device::text), k.user_id, k.device, k.apodo, k.created_at, k.dia,
           0, 0, 0, 0, 0, public.camiseta_pts(k.ok, k.intentos)
    from public.camiseta_dia k
    where k.dia >= p_lunes and k.dia <= least(p_lunes + 6, public.hoy_ar())
  ), s as (
    select x.k, min(x.uid::text)::uuid as uid, min(x.dv::text)::uuid as dv,
           (array_agg(x.ap order by x.t desc) filter (where x.ap is not null))[1] as ap,
           sum(x.pq) as pq, sum(x.pc) as pc, sum(x.pg) as pg, sum(x.pa) as pa, sum(x.pe) as pe, sum(x.pk) as pk, count(distinct x.d) as nd
    from x group by x.k
  )
  select s.k, s.uid, case when s.uid is null then s.dv end, coalesce(p.apodo, s.ap),
         s.pq + s.pc + s.pg + s.pa + s.pe + s.pk, s.pq, s.pc, s.pg, s.pa, s.pe, s.pk, s.nd
  from s left join public.perfiles p on p.user_id = s.uid
$$;

create function public.general_ranking_semana(p_device uuid default null)
returns table (puesto bigint, apodo text, puntos bigint, quien bigint, copa bigint, grilla bigint, anio bigint, escudo bigint, camiseta bigint, dias bigint, cuenta boolean, yo boolean)
language sql stable security definer set search_path = '' as $$
  with r as (
    select rank() over (order by s.puntos desc, s.dias desc) as puesto, s.apodo, s.puntos, s.quien, s.copa, s.grilla, s.anio, s.escudo, s.camiseta, s.dias,
           s.uid is not null as cuenta,
           coalesce(s.uid = auth.uid(), false) or coalesce(s.device = p_device, false) as yo
    from public.general_puntos_semana(date_trunc('week', public.hoy_ar())::date) s
  )
  select * from r order by r.puesto
$$;

create function public.campeones(p_device uuid default null)
returns table (lunes date, puesto smallint, apodo text, puntos int, quien int, copa int, grilla int, anio int, escudo int, camiseta int, dias smallint,
               cuenta boolean, yo boolean, jugador text, provisorio boolean, jugadores int)
language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  w date;
  esta date := date_trunc('week', public.hoy_ar())::date;
begin
  -- guarda las semanas que ya cerraron (lunes 00:15, hora argentina)
  for w in select generate_series(date '2026-12-14', esta - 7, interval '7 days')::date loop
    if (now() at time zone 'America/Argentina/Buenos_Aires') >= (w + 7) + interval '15 minutes' and not exists (select 1 from public.campeones_cerradas c where c.lunes = w) then
      insert into public.campeones_cerradas (lunes, jugadores)
      values (w, (select count(*) from public.general_puntos_semana(w))) on conflict do nothing;
      if found then
        insert into public.campeones_semana (lunes, puesto, apodo, puntos, quien, copa, grilla, anio, escudo, camiseta, dias, cuenta, user_id, device)
        select w, r.puesto, coalesce(r.apodo, '—'), r.puntos, r.quien, r.copa, r.grilla, r.anio, r.escudo, r.camiseta, r.dias, r.uid is not null, r.uid, r.device
        from (select s.*, rank() over (order by s.puntos desc, s.dias desc) as puesto
              from public.general_puntos_semana(w) s) r
        where r.puesto <= 3;
      end if;
    end if;
  end loop;

  return query
    select c.lunes, c.puesto, c.apodo, c.puntos, c.quien, c.copa, c.grilla, c.anio, c.escudo, c.camiseta, c.dias, c.cuenta,
           coalesce(c.user_id = auth.uid(), false) or coalesce(c.device = p_device, false),
           md5('campeon:' || coalesce(c.user_id::text, c.device::text)), false, x.jugadores
    from public.campeones_semana c join public.campeones_cerradas x on x.lunes = c.lunes
    union all
    -- lunes de 00:00 a 00:15: la semana pasada todavía sin guardar, calculada en vivo
    select r.lunes, r.puesto::smallint, coalesce(r.apodo, '—'), r.puntos::int, r.quien::int, r.copa::int, r.grilla::int, r.anio::int, r.escudo::int, r.camiseta::int, r.dias::smallint,
           r.uid is not null,
           coalesce(r.uid = auth.uid(), false) or coalesce(r.device = p_device, false),
           md5('campeon:' || r.k), true, r.n::int
    from (select esta - 7 as lunes, s.*, rank() over (order by s.puntos desc, s.dias desc) as puesto, count(*) over () as n
          from public.general_puntos_semana(esta - 7) s) r
    where r.puesto <= 3 and esta - 7 >= date '2026-12-14'
      and not exists (select 1 from public.campeones_cerradas x where x.lunes = esta - 7)
    order by 1 desc, 2, 3;
end $$;

-- ---------- cuenta: vincular el navegador y recuperar resultados ----------
create or replace function public.vincular_dispositivo(p_device uuid) returns json language plpgsql volatile security definer set search_path = '' as $$
declare a text; nc int; nq int; ng int; na int; ne int; nk int;
begin
  if auth.uid() is null then raise exception 'sin sesion'; end if;
  if p_device is null then return json_build_object('copa', 0, 'quien', 0, 'grilla', 0, 'anio', 0, 'escudo', 0, 'camiseta', 0); end if;
  select apodo into a from public.perfiles where user_id = auth.uid();
  delete from public.copa_dia c where c.device = p_device and c.user_id is null
    and exists (select 1 from public.copa_dia x where x.dia = c.dia and x.user_id = auth.uid());
  update public.copa_dia set user_id = auth.uid(), device = null, apodo = coalesce(a, apodo) where device = p_device and user_id is null;
  get diagnostics nc = row_count;
  delete from public.quien_dia q where q.device = p_device and q.user_id is null
    and exists (select 1 from public.quien_dia x where x.dia = q.dia and x.user_id = auth.uid());
  update public.quien_dia set user_id = auth.uid(), device = null, apodo = null where device = p_device and user_id is null;
  get diagnostics nq = row_count;
  delete from public.grilla_dia g where g.device = p_device and g.user_id is null
    and exists (select 1 from public.grilla_dia x where x.dia = g.dia and x.user_id = auth.uid());
  update public.grilla_dia set user_id = auth.uid(), device = null, apodo = null where device = p_device and user_id is null;
  get diagnostics ng = row_count;
  delete from public.anio_dia g where g.device = p_device and g.user_id is null
    and exists (select 1 from public.anio_dia x where x.dia = g.dia and x.user_id = auth.uid());
  update public.anio_dia set user_id = auth.uid(), device = null, apodo = null where device = p_device and user_id is null;
  get diagnostics na = row_count;
  delete from public.escudo_dia g where g.device = p_device and g.user_id is null
    and exists (select 1 from public.escudo_dia x where x.dia = g.dia and x.user_id = auth.uid());
  update public.escudo_dia set user_id = auth.uid(), device = null, apodo = null where device = p_device and user_id is null;
  get diagnostics ne = row_count;
  delete from public.camiseta_dia g where g.device = p_device and g.user_id is null
    and exists (select 1 from public.camiseta_dia x where x.dia = g.dia and x.user_id = auth.uid());
  update public.camiseta_dia set user_id = auth.uid(), device = null, apodo = null where device = p_device and user_id is null;
  get diagnostics nk = row_count;
  -- el podio queda con el apodo y los puntos con que se ganó; solo pasa a reconocerse desde la cuenta
  update public.campeones_semana set user_id = auth.uid() where device = p_device and user_id is null;
  return json_build_object('copa', nc, 'quien', nq, 'grilla', ng, 'anio', na, 'escudo', ne, 'camiseta', nk);
end $$;

create or replace function public.mis_resultados() returns json language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null then null else json_build_object(
    'copa', coalesce((select json_agg(json_build_object('dia', dia, 'reach', reach, 'media', media, 'emojis', emojis) order by dia)
                      from public.copa_dia where user_id = auth.uid()), '[]'::json),
    'quien', coalesce((select json_agg(json_build_object('dia', dia, 'intentos', intentos, 'ok', ok, 'filas', filas, 'ids', ids) order by dia)
                       from public.quien_dia where user_id = auth.uid()), '[]'::json),
    'grilla', coalesce((select json_agg(json_build_object('dia', dia, 'puntos', puntos, 'casilleros', casilleros, 'errores', errores, 'celdas', celdas, 'ids', ids) order by dia)
                        from public.grilla_dia where user_id = auth.uid()), '[]'::json),
    'anio', coalesce((select json_agg(json_build_object('dia', dia, 'ok', ok, 'anio', anio) order by dia)
                      from public.anio_dia where user_id = auth.uid()), '[]'::json),
    'escudo', coalesce((select json_agg(json_build_object('dia', dia, 'intentos', intentos, 'ok', ok, 'ids', ids) order by dia)
                        from public.escudo_dia where user_id = auth.uid()), '[]'::json),
    'camiseta', coalesce((select json_agg(json_build_object('dia', dia, 'intentos', intentos, 'ok', ok, 'temps', temps) order by dia)
                          from public.camiseta_dia where user_id = auth.uid()), '[]'::json)
  ) end
$$;

revoke all on function public.camiseta_puesto(bigint), public.general_puntos_semana(date) from public, anon, authenticated;
revoke all on function public.camiseta_enviar(date, int, boolean, text[], uuid, text), public.camiseta_ranking_dia(date, uuid),
  public.camiseta_ranking_semana(uuid), public.camiseta_resumen_dia(date), public.general_ranking_semana(uuid), public.campeones(uuid) from public;
grant execute on function public.camiseta_enviar(date, int, boolean, text[], uuid, text), public.camiseta_ranking_dia(date, uuid),
  public.camiseta_ranking_semana(uuid), public.camiseta_resumen_dia(date), public.general_ranking_semana(uuid), public.campeones(uuid) to anon, authenticated;
