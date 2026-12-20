-- El apodo de la cuenta se elige una sola vez y no se puede cambiar.
-- Reemplaza guardar_apodo (cuentas.sql): si la cuenta ya tiene apodo, tira 'apodo fijo' y no toca nada.
-- Sin cuenta el apodo vive solo en el navegador y la página no ofrece cambiarlo.

create or replace function public.guardar_apodo(p_apodo text) returns json language plpgsql volatile security definer set search_path = '' as $$
declare a text;
begin
  if auth.uid() is null then raise exception 'sin sesion'; end if;
  a := public.limpiar_apodo(p_apodo);
  if a is null then raise exception 'apodo invalido'; end if;
  insert into public.perfiles (user_id, apodo) values (auth.uid(), a)
  on conflict (user_id) do nothing;
  if not found then raise exception 'apodo fijo'; end if;
  -- el apodo se muestra en los rankings que ya tenga
  update public.copa_dia set apodo = a where user_id = auth.uid();
  return json_build_object('apodo', a);
end $$;
