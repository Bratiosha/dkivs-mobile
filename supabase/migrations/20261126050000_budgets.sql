-- F-03 Biudžetai ir limitai su įspėjimais.
--
--  * Padalinio metinis komandiruočių biudžetas (departments.annual_budget).
--  * Įmonės vienos komandiruotės planuotų išlaidų limitas
--    (organizations.trip_cost_limit).
-- Viršijimas neblokuoja — darbuotojas ir tvirtinantis vadovas mato įspėjimą.

alter table public.departments
  add column annual_budget numeric(12, 2) check (annual_budget is null or annual_budget >= 0);

alter table public.organizations
  add column trip_cost_limit numeric(12, 2) check (trip_cost_limit is null or trip_cost_limit > 0);

create function public.set_department_budget(p_id uuid, p_amount numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.employees := public.require_admin();
begin
  if p_amount is not null and (p_amount < 0 or p_amount > 9999999999) then
    raise exception 'INVALID_INPUT';
  end if;
  update public.departments
    set annual_budget = round(p_amount, 2)
    where id = p_id and organization_id = me.organization_id;
  if not found then
    raise exception 'NOT_FOUND';
  end if;
end;
$$;

create function public.set_trip_cost_limit(p_amount numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.employees := public.require_admin();
begin
  if p_amount is not null and (p_amount <= 0 or p_amount > 9999999999) then
    raise exception 'INVALID_INPUT';
  end if;
  update public.organizations
    set trip_cost_limit = round(p_amount, 2)
    where id = me.organization_id;
end;
$$;

revoke execute on function public.set_department_budget(uuid, numeric) from public, anon;
revoke execute on function public.set_trip_cost_limit(numeric) from public, anon;
grant execute on function public.set_department_budget(uuid, numeric) to authenticated;
grant execute on function public.set_trip_cost_limit(numeric) to authenticated;

-- ---------------------------------------------------------------------------
-- Biudžeto panaudojimas metams: patvirtintų ir laukiančių komandiruočių
-- planuotos išlaidos (pagal išvykimo metus). Mato admin, buhalteris ir
-- to padalinio vadovas.
-- ---------------------------------------------------------------------------
create function public.department_budget_usage(p_department_id uuid, p_year int)
returns table (budget numeric, approved numeric, pending numeric)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me public.employees;
  dep public.departments;
begin
  select * into me from public.employees
  where auth_user_id = auth.uid() and status = 'active';
  select * into dep from public.departments where id = p_department_id;
  if me.id is null or dep.id is null
    or dep.organization_id <> me.organization_id
    or not (
      me.role in ('admin', 'finance')
      or (me.role = 'manager' and me.department_id = dep.id)
    )
  then
    raise exception 'FORBIDDEN';
  end if;

  return query
    select
      dep.annual_budget,
      coalesce(sum(t.estimated_cost) filter (where t.status = 'approved'), 0),
      coalesce(sum(t.estimated_cost) filter (where t.status in ('pending', 'returned')), 0)
    from public.trip_requests t
    where t.department_id = dep.id
      and extract(year from t.start_date)::int = p_year;
end;
$$;

revoke execute on function public.department_budget_usage(uuid, int) from public, anon;
grant execute on function public.department_budget_usage(uuid, int) to authenticated;
