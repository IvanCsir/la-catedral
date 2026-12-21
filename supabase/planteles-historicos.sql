-- Planteles históricos en la Copa del Día (scripts/historicos.mjs).
-- El año de cada jugador del equipo puede ser de antes de 2000 ("1999") o un período ("2003-06").
-- Los jugadores que no están en Transfermarkt tienen códigos negativos: ya pasan la validación (son números)
-- y copa_resumen_dia los convierte bien con ::int.
-- Es la misma copa_enviar de apodo-sin-cuenta.sql; sólo cambia la expresión del año.

create or replace function public.copa_enviar(p_dia date, p_reach int, p_media int, p_emojis text, p_formacion text, p_equipo jsonb,
                                              p_device uuid default null, p_apodo text default null)
returns json language plpgsql security definer set search_path = '' as $$
declare a text; v_id bigint;
begin
  if auth.uid() is not null then
    select apodo into a from public.perfiles where user_id = auth.uid();
    if a is null then raise exception 'sin apodo'; end if;
  else
    if p_device is null then raise exception 'device invalido'; end if;
    a := public.limpiar_apodo(p_apodo);
    if a is null then raise exception 'apodo invalido'; end if;
  end if;
  if p_dia is null or p_dia > public.hoy_ar() or p_dia < public.hoy_ar() - 1 then raise exception 'dia invalido'; end if;
  if p_reach is null or p_reach < 0 or p_reach > 6 or p_media is null or p_media < 40 or p_media > 99 then raise exception 'resultado invalido'; end if;
  if p_reach = 6 then
    if p_emojis !~ ('^[🟩🟨]{6}🏆$') then raise exception 'emojis invalidos'; end if;
  else
    if p_emojis !~ ('^[🟩🟨]{' || p_reach || '}🟥$') then raise exception 'emojis invalidos'; end if;
  end if;
  if p_formacion !~ '^[345]-[2345](-[1-3]){0,2}$' then raise exception 'formacion invalida'; end if;
  if jsonb_typeof(p_equipo) <> 'array' or jsonb_array_length(p_equipo) <> 11 then raise exception 'equipo invalido'; end if;
  if exists (select 1 from jsonb_array_elements(p_equipo) e
             where jsonb_typeof(e->'id') <> 'number' or coalesce(e->>'y','') !~ '^(19|20)[0-9]{2}(-[0-9]{2})?$' or char_length(coalesce(e->>'p','')) > 4) then
    raise exception 'equipo invalido';
  end if;
  if auth.uid() is not null then
    insert into public.copa_dia (dia, user_id, apodo, reach, media, emojis, formacion, equipo)
    values (p_dia, auth.uid(), a, p_reach, p_media, p_emojis, p_formacion, p_equipo)
    on conflict (dia, user_id) where user_id is not null do nothing;
    select id into v_id from public.copa_dia where dia = p_dia and user_id = auth.uid();
  else
    insert into public.copa_dia (dia, device, apodo, reach, media, emojis, formacion, equipo)
    values (p_dia, p_device, a, p_reach, p_media, p_emojis, p_formacion, p_equipo)
    on conflict (dia, device) do nothing;
    select id into v_id from public.copa_dia where dia = p_dia and device = p_device;
  end if;
  return public.copa_puesto(v_id);
end $$;
