-- Control de las partidas de prueba (aplicar después de camiseta.sql y album.sql).
-- El truco: jugar el del día sin cuenta en otro navegador (o en incógnito), ver la respuesta y después jugarlo con la cuenta.
-- Al tocar Empezar, cada juego avisa con partida_empezar(p_juego). El navegador viaja en el encabezado x-lepra-device
-- (js/cuenta.js lo manda en todas las llamadas) y la conexión se guarda como un resumen de la IP que cambia cada día.
-- La IP no se guarda nunca, y las partidas de más de una semana se borran.
--
-- Un resultado (con cuenta o con apodo) no entra al ranking si, ese día y en ese juego, desde la misma conexión,
-- antes de que este navegador empezara, empezó otro navegador que:
--   - apareció por primera vez ese día (un incógnito siempre aparece así), y
--   - no es de otra cuenta (no jugó nadie con sesión desde ahí).
-- Ese resultado queda en fuera_ranking: sigue en las estadísticas y la racha (mis_resultados) y no suma puntos.
-- La función de envío devuelve puesto null, y la página lo avisa.
-- Si después ese otro navegador se vincula a la cuenta, lo jugado ahí con apodo pasa a la cuenta (vincular_dispositivo) y cuenta.
-- La Copa del Día no tiene botón Empezar y queda afuera.

create table public.dispositivos (
  device uuid primary key,
  primero date not null,                                    -- día en que apareció
  user_id uuid references auth.users on delete set null,   -- última cuenta que jugó con sesión desde ahí
  visto timestamptz not null default now()
);
create table public.partidas (
  id bigint generated always as identity primary key,
  juego text not null,
  dia date not null,
  device uuid not null,
  red text not null,              -- md5 de la IP (o del /64 en IPv6) con el día y un secreto
  user_id uuid,
  created_at timestamptz not null default now(),
  unique (juego, dia, device)
);
create index partidas_red on public.partidas (dia, juego, red);
create table public.fuera_ranking (
  juego text not null,
  dia date not null,
  quien text not null,            -- user_id o device
  user_id uuid references auth.users on delete cascade,
  device uuid,
  fila jsonb not null,            -- la fila que no entró
  created_at timestamptz not null default now(),
  primary key (juego, dia, quien)
);
create table public.secreto (clave text not null);
insert into public.secreto select md5(gen_random_uuid()::text || clock_timestamp()::text);

alter table public.dispositivos enable row level security;
alter table public.partidas enable row level security;
alter table public.fuera_ranking enable row level security;
alter table public.secreto enable row level security;
revoke all on public.dispositivos, public.partidas, public.fuera_ranking, public.secreto from anon, authenticated;

-- el primer día de los navegadores que ya jugaron con apodo sale de sus resultados, así no parecen nuevos
insert into public.dispositivos (device, primero)
select device, min(dia) from (
  select device, dia from public.quien_dia union all select device, dia from public.grilla_dia
  union all select device, dia from public.anio_dia union all select device, dia from public.escudo_dia
  union all select device, dia from public.camiseta_dia union all select device, dia from public.copa_dia
) x where device is not null group by device
on conflict (device) do update set primero = least(public.dispositivos.primero, excluded.primero);

-- el navegador que hace el pedido (encabezado x-lepra-device)
create function public.req_device() returns uuid language sql stable set search_path = '' as $$
  select case when d ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then d::uuid end
  from (select current_setting('request.headers', true)::json->>'x-lepra-device' as d) x
$$;

-- la conexión del pedido, resumida: en IPv6 cuenta la red de la casa (los primeros 64 bits)
create function public.req_red(p_dia date) returns text language plpgsql stable security definer set search_path = '' as $$
declare h json; ip text; i inet;
begin
  h := current_setting('request.headers', true)::json;
  if h is null then return null; end if;
  ip := coalesce(nullif(trim(h->>'cf-connecting-ip'), ''), nullif(trim(split_part(h->>'x-forwarded-for', ',', 1)), ''));
  if ip is null then return null; end if;
  begin i := ip::inet; exception when others then return null; end;
  if family(i) = 6 then i := network(set_masklen(i, 64)); end if;
  return md5(host(i) || '|' || p_dia || '|' || (select clave from public.secreto limit 1));
end $$;

-- al tocar Empezar
create function public.partida_empezar(p_juego text) returns void language plpgsql volatile security definer set search_path = '' as $$
declare d uuid := public.req_device(); r text; hoy date := public.hoy_ar();
begin
  if p_juego not in ('quien', 'grilla', 'anio', 'escudo', 'camiseta') or d is null then return; end if;
  r := public.req_red(hoy);
  if r is null then return; end if;
  insert into public.dispositivos (device, primero, user_id) values (d, hoy, auth.uid())
  on conflict (device) do update set user_id = coalesce(excluded.user_id, public.dispositivos.user_id), visto = now();
  insert into public.partidas (juego, dia, device, red, user_id) values (p_juego, hoy, d, r, auth.uid())
  on conflict (juego, dia, device) do nothing;
  if random() < 0.02 then delete from public.partidas where dia < hoy - 7; end if;
end $$;

-- ¿hubo antes, desde la misma conexión, una partida de prueba en un navegador nuevo?
create function public.partida_dudosa(p_juego text, p_dia date, p_device uuid, p_user uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare r text := public.req_red(p_dia); desde timestamptz;
begin
  if r is null then return false; end if;
  -- cuándo empezó este navegador (o la cuenta, en cualquiera de sus navegadores)
  select min(created_at) into desde from public.partidas
  where juego = p_juego and dia = p_dia and (device = p_device or (p_user is not null and user_id = p_user));
  return exists (
    select 1 from public.partidas p join public.dispositivos d on d.device = p.device
    where p.juego = p_juego and p.dia = p_dia and p.red = r
      and p.device is distinct from p_device
      and p.created_at < coalesce(desde, now())
      and d.primero = p_dia
      and coalesce(p.user_id, d.user_id) is null
  );
end $$;

-- antes de guardar un resultado nuevo: si es dudoso, va a fuera_ranking en vez de a la tabla del juego
create function public.desviar_dudoso() returns trigger language plpgsql security definer set search_path = '' as $$
declare dv uuid := coalesce(new.device, public.req_device());
begin
  if public.partida_dudosa(tg_argv[0], new.dia, dv, new.user_id) then
    insert into public.fuera_ranking (juego, dia, quien, user_id, device, fila)
    values (tg_argv[0], new.dia, coalesce(new.user_id::text, new.device::text), new.user_id, dv, to_jsonb(new))
    on conflict do nothing;
    return null;
  end if;
  return new;
end $$;

create trigger desviar_dudoso before insert on public.quien_dia for each row execute function public.desviar_dudoso('quien');
create trigger desviar_dudoso before insert on public.grilla_dia for each row execute function public.desviar_dudoso('grilla');
create trigger desviar_dudoso before insert on public.anio_dia for each row execute function public.desviar_dudoso('anio');
create trigger desviar_dudoso before insert on public.escudo_dia for each row execute function public.desviar_dudoso('escudo');
create trigger desviar_dudoso before insert on public.camiseta_dia for each row execute function public.desviar_dudoso('camiseta');

-- los resultados de la cuenta, con los que no entraron al ranking (para la racha en todos los dispositivos)
create or replace function public.mis_resultados() returns json language sql stable security definer set search_path = '' as $$
  with f as (select juego, dia, fila from public.fuera_ranking where user_id = auth.uid())
  select case when auth.uid() is null then null else json_build_object(
    'copa', coalesce((select json_agg(json_build_object('dia', dia, 'reach', reach, 'media', media, 'emojis', emojis) order by dia)
                      from public.copa_dia where user_id = auth.uid()), '[]'::json),
    'quien', coalesce((select json_agg(json_build_object('dia', dia, 'intentos', intentos, 'ok', ok, 'filas', filas, 'ids', ids) order by dia)
                       from (select dia, intentos, ok, filas, ids from public.quien_dia where user_id = auth.uid()
                             union all select q.dia, q.intentos, q.ok, q.filas, q.ids
                             from f, jsonb_populate_record(null::public.quien_dia, f.fila) q
                             where f.juego = 'quien' and not exists (select 1 from public.quien_dia x where x.user_id = auth.uid() and x.dia = f.dia)) t), '[]'::json),
    'grilla', coalesce((select json_agg(json_build_object('dia', dia, 'puntos', puntos, 'casilleros', casilleros, 'errores', errores, 'celdas', celdas, 'ids', ids) order by dia)
                        from (select dia, puntos, casilleros, errores, celdas, ids from public.grilla_dia where user_id = auth.uid()
                              union all select g.dia, g.puntos, g.casilleros, g.errores, g.celdas, g.ids
                              from f, jsonb_populate_record(null::public.grilla_dia, f.fila) g
                              where f.juego = 'grilla' and not exists (select 1 from public.grilla_dia x where x.user_id = auth.uid() and x.dia = f.dia)) t), '[]'::json),
    'anio', coalesce((select json_agg(json_build_object('dia', dia, 'ok', ok, 'anio', anio) order by dia)
                      from (select dia, ok, anio from public.anio_dia where user_id = auth.uid()
                            union all select a.dia, a.ok, a.anio
                            from f, jsonb_populate_record(null::public.anio_dia, f.fila) a
                            where f.juego = 'anio' and not exists (select 1 from public.anio_dia x where x.user_id = auth.uid() and x.dia = f.dia)) t), '[]'::json),
    'escudo', coalesce((select json_agg(json_build_object('dia', dia, 'intentos', intentos, 'ok', ok, 'ids', ids) order by dia)
                        from (select dia, intentos, ok, ids from public.escudo_dia where user_id = auth.uid()
                              union all select e.dia, e.intentos, e.ok, e.ids
                              from f, jsonb_populate_record(null::public.escudo_dia, f.fila) e
                              where f.juego = 'escudo' and not exists (select 1 from public.escudo_dia x where x.user_id = auth.uid() and x.dia = f.dia)) t), '[]'::json),
    'camiseta', coalesce((select json_agg(json_build_object('dia', dia, 'intentos', intentos, 'ok', ok, 'temps', temps) order by dia)
                          from (select dia, intentos, ok, temps from public.camiseta_dia where user_id = auth.uid()
                                union all select c.dia, c.intentos, c.ok, c.temps
                                from f, jsonb_populate_record(null::public.camiseta_dia, f.fila) c
                                where f.juego = 'camiseta' and not exists (select 1 from public.camiseta_dia x where x.user_id = auth.uid() and x.dia = f.dia)) t), '[]'::json)
  ) end
$$;

-- el sobre por jugar los seis juegos del día cuenta también los que no entraron al ranking
create or replace function public.juegos_hoy(p_user uuid) returns integer language sql stable set search_path = '' as $$
  select (exists (select 1 from public.quien_dia where user_id = p_user and dia = public.hoy_ar()))::int
       + (exists (select 1 from public.copa_dia where user_id = p_user and dia = public.hoy_ar()))::int
       + (exists (select 1 from public.grilla_dia where user_id = p_user and dia = public.hoy_ar()))::int
       + (exists (select 1 from public.anio_dia where user_id = p_user and dia = public.hoy_ar()))::int
       + (exists (select 1 from public.escudo_dia where user_id = p_user and dia = public.hoy_ar()))::int
       + (exists (select 1 from public.camiseta_dia where user_id = p_user and dia = public.hoy_ar()))::int
       + (select count(distinct juego) from public.fuera_ranking f where f.user_id = p_user and f.dia = public.hoy_ar()
          and not exists (select 1 from public.quien_dia x where f.juego = 'quien' and x.user_id = p_user and x.dia = f.dia)
          and not exists (select 1 from public.grilla_dia x where f.juego = 'grilla' and x.user_id = p_user and x.dia = f.dia)
          and not exists (select 1 from public.anio_dia x where f.juego = 'anio' and x.user_id = p_user and x.dia = f.dia)
          and not exists (select 1 from public.escudo_dia x where f.juego = 'escudo' and x.user_id = p_user and x.dia = f.dia)
          and not exists (select 1 from public.camiseta_dia x where f.juego = 'camiseta' and x.user_id = p_user and x.dia = f.dia))::int
$$;

revoke all on function public.req_device(), public.req_red(date), public.partida_dudosa(text, date, uuid, uuid), public.desviar_dudoso(),
  public.partida_empezar(text) from public, anon, authenticated;
grant execute on function public.partida_empezar(text) to anon, authenticated;
