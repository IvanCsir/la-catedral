-- Tabla de campeones (aplicar sobre anio.sql): el podio del ranking general de cada semana queda guardado.
--
-- - general_puntos_semana(p_lunes): los puntos del ranking general de la semana que empieza ese lunes (interna).
--   general_ranking_semana pasa a usarla, así la semana en curso y el podio guardado se calculan igual.
-- - campeones(p_device): todas las semanas cerradas con su podio (puesto <= 3; con empate entran todos).
--   La semana cierra el domingo a la medianoche (hora argentina), con 15 minutos de gracia para las partidas
--   empezadas el domingo a la noche: desde el lunes a las 00:15 la primera llamada guarda el podio. Entre las 00:00
--   y las 00:15 se devuelve calculada en vivo, con provisorio = true. Un resultado del domingo que llegue después
--   (las páginas aceptan el día anterior) cuenta para el ranking de ese día, pero ya no cambia el podio.
--   jugador: identificador opaco para contar títulos (no sirve para jugar en nombre de nadie).
-- - vincular_dispositivo: además ata a la cuenta los podios ganados con apodo en ese navegador.

create table public.campeones_cerradas (
  lunes date primary key,
  jugadores int not null default 0,
  created_at timestamptz not null default now()
);

create table public.campeones_semana (
  id bigint generated always as identity primary key,
  lunes date not null references public.campeones_cerradas (lunes),
  puesto smallint not null,
  apodo text not null,
  puntos int not null,
  quien int not null, copa int not null, grilla int not null, anio int not null,
  dias smallint not null,
  cuenta boolean not null,
  user_id uuid,
  device uuid
);
create index campeones_semana_lunes on public.campeones_semana (lunes);
alter table public.campeones_cerradas enable row level security;
alter table public.campeones_semana enable row level security;
revoke all on public.campeones_cerradas, public.campeones_semana from anon, authenticated;

-- ---------- puntos de una semana (lunes a domingo, hora argentina; la semana en curso, hasta hoy) ----------
create function public.general_puntos_semana(p_lunes date)
returns table (k text, uid uuid, device uuid, apodo text, puntos bigint, quien bigint, copa bigint, grilla bigint, anio bigint, dias bigint)
language sql stable security definer set search_path = '' as $$
  with x as (
    select coalesce(q.user_id::text, q.device::text) as k, q.user_id as uid, q.device as dv, q.apodo as ap, q.created_at as t, q.dia as d,
           case when not q.ok then 0 when q.intentos = 1 then 10 when q.intentos = 2 then 8 when q.intentos = 3 then 6
                when q.intentos = 4 then 4 when q.intentos = 5 then 3 else 2 end as pq,
           0 as pc, 0 as pg, 0 as pa
    from public.quien_dia q
    where q.dia >= p_lunes and q.dia <= least(p_lunes + 6, public.hoy_ar())
    union all
    select coalesce(c.user_id::text, c.device::text), c.user_id, c.device, c.apodo, c.created_at, c.dia,
           0, (array[0,1,2,3,5,7,10])[c.reach + 1], 0, 0
    from public.copa_dia c
    where c.dia >= p_lunes and c.dia <= least(p_lunes + 6, public.hoy_ar())
    union all
    select coalesce(g.user_id::text, g.device::text), g.user_id, g.device, g.apodo, g.created_at, g.dia,
           0, 0, g.casilleros + (case when g.casilleros = 9 then 1 else 0 end), 0
    from public.grilla_dia g
    where g.dia >= p_lunes and g.dia <= least(p_lunes + 6, public.hoy_ar())
    union all
    select coalesce(a.user_id::text, a.device::text), a.user_id, a.device, a.apodo, a.created_at, a.dia,
           0, 0, 0, case when a.ok then 10 else 0 end
    from public.anio_dia a
    where a.dia >= p_lunes and a.dia <= least(p_lunes + 6, public.hoy_ar())
  ), s as (
    select x.k, min(x.uid::text)::uuid as uid, min(x.dv::text)::uuid as dv,
           (array_agg(x.ap order by x.t desc) filter (where x.ap is not null))[1] as ap,
           sum(x.pq) as pq, sum(x.pc) as pc, sum(x.pg) as pg, sum(x.pa) as pa, count(distinct x.d) as nd
    from x group by x.k
  )
  select s.k, s.uid, case when s.uid is null then s.dv end, coalesce(p.apodo, s.ap),
         s.pq + s.pc + s.pg + s.pa, s.pq, s.pc, s.pg, s.pa, s.nd
  from s left join public.perfiles p on p.user_id = s.uid
$$;

-- misma salida que antes (anio.sql), ahora sobre general_puntos_semana
create or replace function public.general_ranking_semana(p_device uuid default null)
returns table (puesto bigint, apodo text, puntos bigint, quien bigint, copa bigint, grilla bigint, anio bigint, dias bigint, cuenta boolean, yo boolean)
language sql stable security definer set search_path = '' as $$
  with r as (
    select rank() over (order by s.puntos desc, s.dias desc) as puesto, s.apodo, s.puntos, s.quien, s.copa, s.grilla, s.anio, s.dias,
           s.uid is not null as cuenta,
           coalesce(s.uid = auth.uid(), false) or coalesce(s.device = p_device, false) as yo
    from public.general_puntos_semana(date_trunc('week', public.hoy_ar())::date) s
  )
  select * from r order by r.puesto
$$;

-- ---------- campeones ----------
create function public.campeones(p_device uuid default null)
returns table (lunes date, puesto smallint, apodo text, puntos int, quien int, copa int, grilla int, anio int, dias smallint,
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
        insert into public.campeones_semana (lunes, puesto, apodo, puntos, quien, copa, grilla, anio, dias, cuenta, user_id, device)
        select w, r.puesto, coalesce(r.apodo, '—'), r.puntos, r.quien, r.copa, r.grilla, r.anio, r.dias, r.uid is not null, r.uid, r.device
        from (select s.*, rank() over (order by s.puntos desc, s.dias desc) as puesto
              from public.general_puntos_semana(w) s) r
        where r.puesto <= 3;
      end if;
    end if;
  end loop;

  return query
    select c.lunes, c.puesto, c.apodo, c.puntos, c.quien, c.copa, c.grilla, c.anio, c.dias, c.cuenta,
           coalesce(c.user_id = auth.uid(), false) or coalesce(c.device = p_device, false),
           md5('campeon:' || coalesce(c.user_id::text, c.device::text)), false, x.jugadores
    from public.campeones_semana c join public.campeones_cerradas x on x.lunes = c.lunes
    union all
    -- lunes de 00:00 a 00:15: la semana pasada todavía sin guardar, calculada en vivo
    select r.lunes, r.puesto::smallint, coalesce(r.apodo, '—'), r.puntos::int, r.quien::int, r.copa::int, r.grilla::int, r.anio::int, r.dias::smallint,
           r.uid is not null,
           coalesce(r.uid = auth.uid(), false) or coalesce(r.device = p_device, false),
           md5('campeon:' || r.k), true, r.n::int
    from (select esta - 7 as lunes, s.*, rank() over (order by s.puntos desc, s.dias desc) as puesto, count(*) over () as n
          from public.general_puntos_semana(esta - 7) s) r
    where r.puesto <= 3 and esta - 7 >= date '2026-12-14'
      and not exists (select 1 from public.campeones_cerradas x where x.lunes = esta - 7)
    order by 1 desc, 2, 3;
end $$;

-- ---------- vincular: lo de anio.sql + los podios ganados con apodo en este navegador ----------
create or replace function public.vincular_dispositivo(p_device uuid) returns json language plpgsql volatile security definer set search_path = '' as $$
declare a text; nc int; nq int; ng int; na int;
begin
  if auth.uid() is null then raise exception 'sin sesion'; end if;
  if p_device is null then return json_build_object('copa', 0, 'quien', 0, 'grilla', 0, 'anio', 0); end if;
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
  -- el podio queda con el apodo y los puntos con que se ganó; solo pasa a reconocerse desde la cuenta
  update public.campeones_semana set user_id = auth.uid() where device = p_device and user_id is null;
  return json_build_object('copa', nc, 'quien', nq, 'grilla', ng, 'anio', na);
end $$;

revoke all on function public.general_puntos_semana(date) from public, anon, authenticated;
revoke all on function public.campeones(uuid) from public;
grant execute on function public.campeones(uuid) to anon, authenticated;
