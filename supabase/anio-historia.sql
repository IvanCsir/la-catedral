-- ¿De qué año es? con planteles desde 1913 (js/jugadores.js): anio_enviar aceptaba años desde 2008.
-- Aplicar antes de Jugadores.DESDE: si no, a quien elija un año anterior a 2008 no le entra el resultado al ranking.
-- Es la misma anio_enviar de anio.sql; sólo cambia el año mínimo. No toca los resultados guardados.

alter table public.anio_dia drop constraint anio_dia_anio_check;
alter table public.anio_dia add constraint anio_dia_anio_check check (anio between 1913 and 2100);

create or replace function public.anio_enviar(p_dia date, p_ok boolean, p_anio int,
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
  if p_ok is null or p_anio is null or p_anio < 1913 or p_anio > 2100 then raise exception 'resultado invalido'; end if;
  if auth.uid() is not null then
    insert into public.anio_dia (dia, user_id, ok, anio) values (p_dia, auth.uid(), p_ok, p_anio)
    on conflict (dia, user_id) where user_id is not null do nothing;
    select id into v_id from public.anio_dia where dia = p_dia and user_id = auth.uid();
  else
    insert into public.anio_dia (dia, device, apodo, ok, anio) values (p_dia, p_device, a, p_ok, p_anio)
    on conflict (dia, device) where device is not null do nothing;
    select id into v_id from public.anio_dia where dia = p_dia and device = p_device;
  end if;
  return public.anio_puesto(v_id);
end $$;
