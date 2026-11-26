-- Avanso apskaita.
--
-- Buhalteris (arba admin) įrašo išmokėtą avansą patvirtintai komandiruotei.
-- Programėlė apskaičiuoja: iš viso atlyginti (išlaidos + dienpinigiai) − avansas
-- = mokėtina darbuotojui (teigiama) arba grąžintina (neigiama).

alter table public.trip_requests
  add column advance_amount numeric(10, 2) check (advance_amount > 0),
  add column advance_paid_at timestamptz,
  add column advance_recorded_by uuid references public.employees;

-- p_amount = 0 — avanso įrašas pašalinamas (pvz. įvesta per klaidą)
create function public.record_trip_advance(p_id uuid, p_amount numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.employees;
  req public.trip_requests;
begin
  select * into me from public.employees
  where auth_user_id = auth.uid() and status = 'active';
  if not found or me.role not in ('finance', 'admin') then
    raise exception 'FORBIDDEN';
  end if;

  select * into req from public.trip_requests where id = p_id for update;
  if not found or req.organization_id <> me.organization_id then
    raise exception 'NOT_FOUND';
  end if;
  if req.employee_id = me.id then
    raise exception 'FORBIDDEN';
  end if;
  if req.status <> 'approved' or req.report_status = 'paid' then
    raise exception 'INVALID_STATE';
  end if;
  if p_amount is null or p_amount < 0 then
    raise exception 'INVALID_INPUT';
  end if;

  update public.trip_requests
  set advance_amount = nullif(round(p_amount, 2), 0),
      advance_paid_at = case when p_amount > 0 then now() end,
      advance_recorded_by = case when p_amount > 0 then me.id end
  where id = p_id;
end;
$$;

revoke execute on function public.record_trip_advance(uuid, numeric) from public, anon;
grant execute on function public.record_trip_advance(uuid, numeric) to authenticated;
