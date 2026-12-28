-- El álbum de figuritas y los cambios entre hinchas. Va después de cuentas.sql y de los juegos: usa perfiles, hoy_ar()
-- y las tablas *_dia de los seis juegos. Las figuritas que existen se cargan con figuritas.sql (sale de `node scripts/generar-album.mjs`).
--
-- Como en los juegos, nadie toca las tablas directo. Todas estas funciones piden sesión, de Google o de X, y apodo (perfiles):
--   mi_album()                              sobres, figuritas, pedidos y cambios de quien llama
--   abrir_sobre()                           doce al azar entre todas; {salen, estrenos, album}
--   pegar(figuritas)                        las nuevas que ya se vieron en su hoja
--   canjear(figurita)                       tres repetidas por una que falta
--   publicar_cambio(ofrece, busca, cualquiera)  se cruza en el momento o queda esperando; {cambio, album}
--   cancelar_cambio(id)                     la ofrecida vuelve
--   ver_cambios()                           marca como vistos los cambios hechos
--   aceptar_invitacion(codigo)              la cuenta nueva que llegó con el enlace de otro: un sobre para cada uno; {ok, album}
--   ver_premios(ids)                        marca como vistos los avisos de sobres ganados

create table public.figuritas (
  id text primary key,                    -- «1938-j-1704887489», como en datos/album.json
  fuera boolean not null default false    -- ya no está en el álbum: no sale más, pero quien la tiene la conserva
);

create table public.albumes (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  dia date not null default public.hoy_ar(),
  sobres smallint not null default 2 check (sobres between 0 and 6),
  extra int not null default 0 check (extra >= 0),   -- los ganados: aparte de los del día y sin tope
  racha int not null default 1,                      -- días seguidos entrando al álbum, hasta «dia»
  codigo text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)  -- el de su enlace para invitar
);

-- Los sobres ganados, uno por fila. La clave evita darlo dos veces: el día; si invitó a alguien, el id de esa cuenta; en «meta», cuántos invitó.
create table public.premios (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  motivo text not null check (motivo in ('juegos', 'racha', 'cambio', 'amigo', 'bienvenida', 'meta')),
  clave text not null,
  de uuid references auth.users on delete set null,  -- en «bienvenida», quién invitó
  dia date not null default public.hoy_ar(),
  visto boolean not null default false,
  unique (user_id, motivo, clave)
);
create index premios_de on public.premios (de) where motivo = 'bienvenida';

-- cuantas incluye la pegada. La que se ofrece en un pedido se descuenta de acá hasta que se cambia o se cancela
create table public.tengo (
  user_id uuid not null references auth.users on delete cascade,
  figurita text not null references public.figuritas,
  cuantas int not null default 1 check (cuantas >= 1),
  nueva boolean not null default true,    -- todavía no se pegó
  primary key (user_id, figurita)
);

create table public.pedidos (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  ofrece text not null references public.figuritas,
  busca text[] not null,                  -- vacío si sirve cualquiera
  cualquiera boolean not null,
  created_at timestamptz not null default now(),
  recibida text references public.figuritas,  -- null mientras está esperando
  con_id uuid references auth.users on delete set null,
  hecho_at timestamptz,
  visto boolean not null default false
);
create index pedidos_user on public.pedidos (user_id);
create index pedidos_con on public.pedidos (con_id);
create index pedidos_ofrece on public.pedidos (ofrece) where recibida is null;
create index pedidos_busca on public.pedidos using gin (busca) where recibida is null;

alter table public.figuritas enable row level security;
alter table public.albumes enable row level security;
alter table public.tengo enable row level security;
alter table public.pedidos enable row level security;
alter table public.premios enable row level security;
revoke all on public.figuritas, public.albumes, public.tengo, public.pedidos, public.premios from public, anon, authenticated;

-- ---------- internas ----------
-- Cuántos de los seis juegos jugó hoy con la cuenta
create function public.juegos_hoy(p_user uuid) returns int language sql stable set search_path = '' as $$
  select (exists (select 1 from public.quien_dia where user_id = p_user and dia = public.hoy_ar()))::int
       + (exists (select 1 from public.copa_dia where user_id = p_user and dia = public.hoy_ar()))::int
       + (exists (select 1 from public.grilla_dia where user_id = p_user and dia = public.hoy_ar()))::int
       + (exists (select 1 from public.anio_dia where user_id = p_user and dia = public.hoy_ar()))::int
       + (exists (select 1 from public.escudo_dia where user_id = p_user and dia = public.hoy_ar()))::int
       + (exists (select 1 from public.camiseta_dia where user_id = p_user and dia = public.hoy_ar()))::int
$$;

create function public.premiar(p_user uuid, p_motivo text, p_clave text) returns void language plpgsql volatile set search_path = '' as $$
begin
  insert into public.premios (user_id, motivo, clave) values (p_user, p_motivo, p_clave) on conflict do nothing;
  if not found then return; end if;
  insert into public.albumes (user_id) values (p_user) on conflict do nothing;
  update public.albumes set extra = extra + 1 where user_id = p_user;
end $$;

-- quien llama, con su álbum creado, los sobres al día y la fila tomada: dos pedidos juntos de la misma persona van en fila
create function public.mi_coleccionista() returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare u uuid := auth.uid(); hoy date := public.hoy_ar(); v_racha int;
begin
  if u is null then raise exception 'sin sesion'; end if;
  if not exists (select 1 from public.perfiles where user_id = u) then raise exception 'sin apodo'; end if;
  insert into public.albumes (user_id) values (u) on conflict do nothing;
  perform 1 from public.albumes where user_id = u for update;
  -- dos por día; los que no se abren se juntan hasta seis
  update public.albumes set sobres = least(6, sobres + 2 * (hoy - dia)), racha = case when hoy - dia = 1 then racha + 1 else 1 end, dia = hoy
    where user_id = u and dia < hoy returning racha into v_racha;
  if v_racha % 7 = 0 then perform public.premiar(u, 'racha', hoy::text); end if;
  if public.juegos_hoy(u) = 6 then perform public.premiar(u, 'juegos', hoy::text); end if;
  return u;
end $$;

create function public.tiene(p_user uuid, p_figurita text) returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from public.tengo t where t.user_id = p_user and t.figurita = p_figurita)
$$;

create function public.dar(p_user uuid, p_figurita text) returns void language sql volatile set search_path = '' as $$
  insert into public.tengo as t (user_id, figurita) values (p_user, p_figurita)
  on conflict (user_id, figurita) do update set cuantas = t.cuantas + 1
$$;

create function public.album_de(p_user uuid) returns json language sql stable set search_path = '' as $$
  select json_build_object(
    'dia', a.dia, 'sobres', a.sobres + a.extra, 'extra', a.extra, 'racha', a.racha, 'codigo', a.codigo,
    'juegos', public.juegos_hoy(p_user),
    'ganados', (select coalesce(json_object_agg(x.motivo, x.n), '{}') from (select p.motivo, count(*) as n from public.premios p where p.user_id = p_user and p.dia = public.hoy_ar() group by p.motivo) x),
    'amigos', (select count(*) from public.premios p where p.de = p_user and p.motivo = 'bienvenida'),
    'premios', (select coalesce(json_agg(json_build_object('id', p.id, 'motivo', p.motivo) order by p.id), '[]') from public.premios p where p.user_id = p_user and not p.visto),
    'tengo', (select coalesce(json_object_agg(t.figurita, t.cuantas), '{}') from public.tengo t where t.user_id = p_user),
    'nuevas', (select coalesce(json_agg(t.figurita), '[]') from public.tengo t where t.user_id = p_user and t.nueva),
    'pedidos', (select coalesce(json_agg(json_build_object('id', p.id, 'ofrece', p.ofrece, 'busca', p.busca, 'cualquiera', p.cualquiera) order by p.id desc), '[]')
                from public.pedidos p where p.user_id = p_user and p.recibida is null),
    'cambios', (select coalesce(json_agg(json_build_object('id', c.id, 'di', c.ofrece, 'recibi', c.recibida, 'con', c.apodo, 'cuando', c.hecho_at, 'visto', c.visto) order by c.hecho_at desc, c.id desc), '[]')
                from (select p.*, o.apodo from public.pedidos p left join public.perfiles o on o.user_id = p.con_id
                      where p.user_id = p_user and p.recibida is not null order by p.hecho_at desc, p.id desc limit 50) c))
  from public.albumes a where a.user_id = p_user
$$;

-- ---------- las que usa la página ----------
create function public.mi_album() returns json language plpgsql volatile security definer set search_path = '' as $$
declare u uuid := public.mi_coleccionista();  -- aparte: en la misma expresión, album_de no vería lo que acaba de cambiar
begin
  return public.album_de(u);
end $$;

create function public.abrir_sobre() returns json language plpgsql volatile security definer set search_path = '' as $$
declare u uuid := public.mi_coleccionista(); v_salen text[]; v_estrenos text[]; f text;
begin
  -- primero los del día, que tienen tope
  update public.albumes set sobres = greatest(sobres - 1, 0), extra = extra - (sobres = 0)::int where user_id = u and sobres + extra > 0;
  if not found then raise exception 'sin sobres'; end if;
  select array_agg(x.id) into v_salen from (select id from public.figuritas where not fuera order by random() limit 12) x;
  select coalesce(array_agg(x), '{}') into v_estrenos from unnest(v_salen) x where not public.tiene(u, x);
  foreach f in array v_salen loop perform public.dar(u, f); end loop;
  return json_build_object('salen', v_salen, 'estrenos', v_estrenos, 'album', public.album_de(u));
end $$;

create function public.pegar(p_figuritas text[]) returns void language plpgsql volatile security definer set search_path = '' as $$
declare u uuid := public.mi_coleccionista();
begin
  update public.tengo set nueva = false where user_id = u and nueva and figurita = any(p_figuritas);
end $$;

create function public.canjear(p_figurita text) returns json language plpgsql volatile security definer set search_path = '' as $$
declare u uuid := public.mi_coleccionista();
begin
  if public.tiene(u, p_figurita) or not exists (select 1 from public.figuritas where id = p_figurita and not fuera) then raise exception 'figurita invalida'; end if;
  for i in 1..3 loop  -- primero de las que más hay
    update public.tengo set cuantas = cuantas - 1 where user_id = u and cuantas > 1
      and figurita = (select t.figurita from public.tengo t where t.user_id = u order by t.cuantas desc, t.figurita limit 1);
    if not found then raise exception 'faltan repetidas'; end if;
  end loop;
  perform public.dar(u, p_figurita);
  return public.album_de(u);
end $$;

-- Dos pedidos se cruzan si cada uno ofrece algo que el otro acepta y todavía no tiene. Entre varios, el más viejo.
-- Alcanza con buscar al publicar: tener más figuritas sólo puede hacer que dos pedidos dejen de servirse.
create function public.publicar_cambio(p_ofrece text, p_busca text[], p_cualquiera boolean) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare u uuid; v_busca text[] := '{}'; o record; v_id bigint; v_cambio json;
begin
  perform pg_advisory_xact_lock(hashtext('catedral.cambios')::bigint);  -- de a uno: si no, dos pedidos simultáneos no se verían
  u := public.mi_coleccionista();
  if p_cualquiera is null or cardinality(coalesce(p_busca, '{}')) > 100 then raise exception 'pedido invalido'; end if;
  if not p_cualquiera then
    select coalesce(array_agg(f.id), '{}') into v_busca from public.figuritas f where f.id = any(p_busca) and not f.fuera and not public.tiene(u, f.id);
    if cardinality(v_busca) = 0 then raise exception 'busca invalida'; end if;
  end if;
  if (select count(*) from public.pedidos where user_id = u and recibida is null) >= 20 then raise exception 'muchos pedidos'; end if;
  update public.tengo set cuantas = cuantas - 1 where user_id = u and figurita = p_ofrece and cuantas > 1;
  if not found then raise exception 'no es repetida'; end if;

  select p.id, p.user_id, p.ofrece, q.apodo into o
  from public.pedidos p left join public.perfiles q on q.user_id = p.user_id
  where p.recibida is null and p.user_id <> u
    and (p_cualquiera or p.ofrece = any(v_busca)) and not public.tiene(u, p.ofrece)
    and (p.cualquiera or p.busca @> array[p_ofrece]) and not public.tiene(p.user_id, p_ofrece)
  order by p.id limit 1;

  if o.id is null then
    insert into public.pedidos (user_id, ofrece, busca, cualquiera) values (u, p_ofrece, v_busca, p_cualquiera);
  else
    update public.pedidos set recibida = p_ofrece, con_id = u, hecho_at = now() where id = o.id;
    insert into public.pedidos (user_id, ofrece, busca, cualquiera, recibida, con_id, hecho_at, visto)
      values (u, p_ofrece, v_busca, p_cualquiera, o.ofrece, o.user_id, now(), true) returning id into v_id;
    perform public.dar(u, o.ofrece);
    perform public.dar(o.user_id, p_ofrece);
    perform public.premiar(u, 'cambio', public.hoy_ar()::text);  -- el primero del día de cada uno
    perform public.premiar(o.user_id, 'cambio', public.hoy_ar()::text);
    v_cambio := json_build_object('id', v_id, 'di', p_ofrece, 'recibi', o.ofrece, 'con', o.apodo);
  end if;
  return json_build_object('cambio', v_cambio, 'album', public.album_de(u));
end $$;

create function public.cancelar_cambio(p_id bigint) returns json language plpgsql volatile security definer set search_path = '' as $$
declare u uuid; v_ofrece text;
begin
  perform pg_advisory_xact_lock(hashtext('catedral.cambios')::bigint);
  u := public.mi_coleccionista();
  delete from public.pedidos where id = p_id and user_id = u and recibida is null returning ofrece into v_ofrece;
  if v_ofrece is not null then perform public.dar(u, v_ofrece); end if;  -- si se cruzó recién, el álbum que vuelve ya lo muestra
  return public.album_de(u);
end $$;

create function public.ver_cambios() returns void language plpgsql volatile security definer set search_path = '' as $$
declare u uuid := public.mi_coleccionista();
begin
  update public.pedidos set visto = true where user_id = u and recibida is not null and not visto;
end $$;

create function public.ver_premios(p_ids bigint[]) returns void language plpgsql volatile security definer set search_path = '' as $$
declare u uuid := public.mi_coleccionista();
begin
  update public.premios set visto = true where user_id = u and id = any(p_ids) and not visto;
end $$;

-- Vale una vez por cuenta, en su primer día de álbum, y sólo si quien invita ya tenía el suyo. Quien invita gana hasta cinco por día;
-- la cuenta nueva se lleva el suyo igual. Al llegar a 3, 10 y 25 invitados hay uno más; ahí cuentan todos, sin el tope diario,
-- pero no los que borraron su cuenta.
create function public.aceptar_invitacion(p_codigo text) returns json language plpgsql volatile security definer set search_path = '' as $$
declare u uuid; v_de uuid; v_ok boolean := false; v_meta int; v_desde timestamptz;
begin
  perform pg_advisory_xact_lock(hashtext('catedral.cambios')::bigint);  -- toca dos álbumes, como los cambios: en fila
  u := public.mi_coleccionista();
  select created_at into v_desde from public.albumes where user_id = u;
  select a.user_id into v_de from public.albumes a where a.codigo = p_codigo and a.user_id <> u and a.created_at < v_desde;
  if v_de is not null and v_desde > now() - interval '1 day'
    and not exists (select 1 from public.premios where user_id = u and motivo = 'bienvenida') then
    v_ok := true;
    perform public.premiar(u, 'bienvenida', '1');
    update public.premios set de = v_de where user_id = u and motivo = 'bienvenida';
    if (select count(*) from public.premios where user_id = v_de and motivo = 'amigo' and dia = public.hoy_ar()) < 5 then
      perform public.premiar(v_de, 'amigo', u::text);
    end if;
    foreach v_meta in array array[3, 10, 25] loop
      if (select count(*) from public.premios p where p.de = v_de and p.motivo = 'bienvenida') >= v_meta then perform public.premiar(v_de, 'meta', v_meta::text); end if;
    end loop;
  end if;
  return json_build_object('ok', v_ok, 'album', public.album_de(u));
end $$;

revoke all on function public.juegos_hoy(uuid), public.premiar(uuid, text, text), public.ver_premios(bigint[]), public.aceptar_invitacion(text), public.mi_coleccionista(), public.tiene(uuid, text), public.dar(uuid, text), public.album_de(uuid), public.mi_album(), public.abrir_sobre(), public.pegar(text[]),
  public.canjear(text), public.publicar_cambio(text, text[], boolean), public.cancelar_cambio(bigint), public.ver_cambios()
  from public, anon, authenticated;
grant execute on function public.mi_album(), public.abrir_sobre(), public.pegar(text[]), public.canjear(text), public.publicar_cambio(text, text[], boolean),
  public.cancelar_cambio(bigint), public.ver_cambios(), public.ver_premios(bigint[]), public.aceptar_invitacion(text) to authenticated;
