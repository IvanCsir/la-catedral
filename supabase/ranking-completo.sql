-- Rankings completos (aplicar después de campeones.sql)
-- Los rankings de Hoy y Semana de cada juego devolvían solo los 20 primeros más tu fila.
-- Ahora devuelven a todos: las páginas muestran los 10 primeros y tu puesto, y el resto
-- en "Ver todo el ranking" (js/ranking.js). Misma firma, así que se mantienen los permisos.

create or replace function public.quien_ranking_dia(p_dia date, p_device uuid default null)
returns table (puesto bigint, apodo text, intentos smallint, ok boolean, cuenta boolean, yo boolean)
language sql stable security definer set search_path = '' as $$
  with r as (
    select rank() over (order by q.ok desc, q.intentos, q.created_at) as puesto, coalesce(p.apodo, q.apodo) as apodo, q.intentos, q.ok,
           q.user_id is not null as cuenta,
           coalesce(q.user_id = auth.uid(), false) or coalesce(q.device = p_device, false) as yo
    from public.quien_dia q left join public.perfiles p on p.user_id = q.user_id
    where q.dia = p_dia
  )
  select * from r order by puesto
$$;

create or replace function public.quien_ranking_semana(p_device uuid default null)
returns table (puesto bigint, apodo text, puntos bigint, dias bigint, cuenta boolean, yo boolean)
language sql stable security definer set search_path = '' as $$
  with s as (
    select coalesce(q.user_id::text, q.device::text) as quien, min(q.user_id::text)::uuid as user_id,
           (array_agg(q.apodo order by q.created_at desc))[1] as apodo_anon,
           bool_or(coalesce(q.user_id = auth.uid(), false) or coalesce(q.device = p_device, false)) as yo,
           sum(case when q.ok then 7 - q.intentos else 0 end) as puntos, count(*) as dias,
           sum(case when q.ok then 1 else 0 end) as acertados
    from public.quien_dia q
    where q.dia >= date_trunc('week', public.hoy_ar())::date and q.dia <= public.hoy_ar()
    group by 1
  ), r as (
    select rank() over (order by s.puntos desc, s.acertados desc, s.dias desc) as puesto, coalesce(p.apodo, s.apodo_anon) as apodo,
           s.puntos, s.dias, s.user_id is not null as cuenta, s.yo
    from s left join public.perfiles p on p.user_id = s.user_id
  )
  select * from r order by puesto
$$;

create or replace function public.copa_ranking_dia(p_dia date, p_device uuid default null)
returns table (puesto bigint, apodo text, reach smallint, media smallint, emojis text, cuenta boolean, yo boolean)
language sql stable security definer set search_path = '' as $$
  with r as (
    select rank() over (order by c.reach desc, c.media desc, c.created_at) as puesto, c.apodo, c.reach, c.media, c.emojis,
           c.user_id is not null as cuenta,
           coalesce(c.user_id = auth.uid(), false) or coalesce(c.device = p_device, false) as yo
    from public.copa_dia c where c.dia = p_dia
  )
  select * from r order by puesto
$$;

create or replace function public.copa_ranking_semana(p_device uuid default null)
returns table (puesto bigint, apodo text, puntos bigint, dias bigint, cuenta boolean, yo boolean)
language sql stable security definer set search_path = '' as $$
  with s as (
    select coalesce(c.user_id::text, c.device::text) as quien, bool_or(c.user_id is not null) as cuenta,
           bool_or(coalesce(c.user_id = auth.uid(), false) or coalesce(c.device = p_device, false)) as yo,
           (array_agg(c.apodo order by c.created_at desc))[1] as apodo,
           sum(case when c.reach = 6 then 10 else c.reach end) as puntos,
           count(*) as dias,
           max(c.reach) as mejor
    from public.copa_dia c
    where c.dia >= date_trunc('week', public.hoy_ar())::date and c.dia <= public.hoy_ar()
    group by 1
  ), r as (
    select rank() over (order by puntos desc, mejor desc, dias desc) as puesto, apodo, puntos, dias, cuenta, yo from s
  )
  select * from r order by puesto
$$;

create or replace function public.grilla_ranking_dia(p_dia date, p_device uuid default null)
returns table (puesto bigint, apodo text, puntos smallint, casilleros smallint, cuenta boolean, yo boolean)
language sql stable security definer set search_path = '' as $$
  with r as (
    select rank() over (order by g.puntos desc, g.casilleros desc, g.created_at) as puesto, coalesce(p.apodo, g.apodo) as apodo,
           g.puntos, g.casilleros, g.user_id is not null as cuenta,
           coalesce(g.user_id = auth.uid(), false) or coalesce(g.device = p_device, false) as yo
    from public.grilla_dia g left join public.perfiles p on p.user_id = g.user_id
    where g.dia = p_dia
  )
  select * from r order by puesto
$$;

create or replace function public.grilla_ranking_semana(p_device uuid default null)
returns table (puesto bigint, apodo text, puntos bigint, dias bigint, cuenta boolean, yo boolean)
language sql stable security definer set search_path = '' as $$
  with s as (
    select coalesce(g.user_id::text, g.device::text) as k, min(g.user_id::text)::uuid as user_id,
           (array_agg(g.apodo order by g.created_at desc))[1] as apodo_anon,
           bool_or(coalesce(g.user_id = auth.uid(), false) or coalesce(g.device = p_device, false)) as yo,
           sum(g.puntos) as puntos, count(*) as dias, sum(g.casilleros) as casilleros
    from public.grilla_dia g
    where g.dia >= date_trunc('week', public.hoy_ar())::date and g.dia <= public.hoy_ar()
    group by 1
  ), r as (
    select rank() over (order by s.puntos desc, s.casilleros desc, s.dias desc) as puesto, coalesce(p.apodo, s.apodo_anon) as apodo,
           s.puntos, s.dias, s.user_id is not null as cuenta, s.yo
    from s left join public.perfiles p on p.user_id = s.user_id
  )
  select * from r order by puesto
$$;

create or replace function public.anio_ranking_dia(p_dia date, p_device uuid default null)
returns table (puesto bigint, apodo text, ok boolean, anio smallint, cuenta boolean, yo boolean)
language sql stable security definer set search_path = '' as $$
  with r as (
    select rank() over (order by g.ok desc, g.created_at) as puesto, coalesce(p.apodo, g.apodo) as apodo,
           g.ok, g.anio, g.user_id is not null as cuenta,
           coalesce(g.user_id = auth.uid(), false) or coalesce(g.device = p_device, false) as yo
    from public.anio_dia g left join public.perfiles p on p.user_id = g.user_id
    where g.dia = p_dia
  )
  select * from r order by puesto
$$;

create or replace function public.anio_ranking_semana(p_device uuid default null)
returns table (puesto bigint, apodo text, puntos bigint, aciertos bigint, dias bigint, cuenta boolean, yo boolean)
language sql stable security definer set search_path = '' as $$
  with s as (
    select coalesce(g.user_id::text, g.device::text) as k, min(g.user_id::text)::uuid as user_id,
           (array_agg(g.apodo order by g.created_at desc))[1] as apodo_anon,
           bool_or(coalesce(g.user_id = auth.uid(), false) or coalesce(g.device = p_device, false)) as yo,
           10 * count(*) filter (where g.ok) as puntos, count(*) filter (where g.ok) as aciertos, count(*) as dias
    from public.anio_dia g
    where g.dia >= date_trunc('week', public.hoy_ar())::date and g.dia <= public.hoy_ar()
    group by 1
  ), r as (
    select rank() over (order by s.puntos desc, s.dias asc) as puesto, coalesce(p.apodo, s.apodo_anon) as apodo,
           s.puntos, s.aciertos, s.dias, s.user_id is not null as cuenta, s.yo
    from s left join public.perfiles p on p.user_id = s.user_id
  )
  select * from r order by puesto
$$;
