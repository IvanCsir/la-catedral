-- Cuentas de X: el que entra con X aparece en los rankings con el @ de su cuenta (aplicar después de apodo-fijo.sql).
-- El @ sale de auth.identities, que sólo escribe Supabase al entrar: no se le cree a user_metadata, que cada uno puede cambiar.
-- Se guarda como apodo de la cuenta, así que lo muestran todos los rankings, los campeones y el álbum sin tocar nada más.
-- Nadie puede ponerse a mano el @ de otro: limpiar_apodo no acepta la arroba.
-- Si el @ no pasa el filtro de palabras de limpiar_apodo, no se usa y la cuenta elige un apodo como las demás.

create or replace function public.mi_perfil() returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); x text; a text;
begin
  if u is null then return null; end if;
  select apodo into a from public.perfiles where user_id = u;
  select '@' || public.limpiar_apodo(i.identity_data->>'user_name') into x
    from auth.identities i where i.user_id = u and i.provider = 'x' and i.identity_data->>'user_name' ~ '^[A-Za-z0-9_]{1,15}$'
    order by i.last_sign_in_at desc nulls last limit 1;
  -- la primera vez, cuando se suma X a una cuenta de Google con el mismo mail, y cuando en X se cambia el @
  if x is not null and x is distinct from a then
    insert into public.perfiles (user_id, apodo) values (u, x) on conflict (user_id) do update set apodo = excluded.apodo;
    update public.copa_dia set apodo = x where user_id = u;
    a := x;
  end if;
  return json_build_object('apodo', a);
end $$;

revoke all on function public.mi_perfil() from public, anon;
grant execute on function public.mi_perfil() to authenticated;
