-- Išsamesnis komandiruotės prašymas ir tvirtinimas (SR-02).
--
-- Tvirtina: padalinio vadovas — savo padalinio prašymus; admin — visos įmonės.
-- Savo paties prašymo tvirtinti negalima. Darbuotojas gali atšaukti savo
-- dar nepatvirtintą prašymą. Būsena keičiama TIK per funkcijas žemiau.

-- ---------------------------------------------------------------------------
-- Nauji laukai
-- ---------------------------------------------------------------------------

alter table public.trip_requests
  add column country text not null default 'Lietuva',
  add column description text not null default '',
  add column host_organization text not null default '',
  add column expected_results text not null default '',
  add column accommodation_needed boolean not null default false,
  add column advance_needed boolean not null default false,
  add column substitute text not null default '',
  add column cost_transport numeric(10, 2) check (cost_transport >= 0),
  add column cost_accommodation numeric(10, 2) check (cost_accommodation >= 0),
  add column cost_other numeric(10, 2) check (cost_other >= 0);

-- Ankstesnė bendra suma perkeliama į „kitos išlaidos“, o bendra suma
-- toliau skaičiuojama automatiškai iš išlaidų eilučių
update public.trip_requests set cost_other = estimated_cost where estimated_cost is not null;
alter table public.trip_requests drop column estimated_cost;
alter table public.trip_requests
  add column estimated_cost numeric(10, 2) generated always as (
    case
      when cost_transport is null and cost_accommodation is null and cost_other is null then null
      else coalesce(cost_transport, 0) + coalesce(cost_accommodation, 0) + coalesce(cost_other, 0)
    end
  ) stored;

-- ---------------------------------------------------------------------------
-- Tvirtinimas / atmetimas
-- ---------------------------------------------------------------------------

create function public.decide_trip_request(
  p_id uuid, p_approve boolean, p_comment text default null
)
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
  if not found then
    raise exception 'FORBIDDEN';
  end if;

  select * into req from public.trip_requests where id = p_id for update;
  if not found then
    raise exception 'NOT_FOUND';
  end if;

  if req.employee_id = me.id
    or not (
      (me.role = 'manager' and me.department_id = req.department_id)
      or (me.role = 'admin' and me.organization_id = req.organization_id)
    )
  then
    raise exception 'FORBIDDEN';
  end if;

  if req.status <> 'pending' then
    raise exception 'ALREADY_DECIDED';
  end if;

  -- Atmetant būtina nurodyti priežastį
  if not p_approve and coalesce(trim(p_comment), '') = '' then
    raise exception 'COMMENT_REQUIRED';
  end if;

  update public.trip_requests
  set status = case when p_approve then 'approved'::public.trip_status
                    else 'rejected'::public.trip_status end,
      decided_by = me.id,
      decided_at = now(),
      decision_comment = nullif(trim(p_comment), '')
  where id = p_id;
end;
$$;

create function public.cancel_trip_request(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  req public.trip_requests;
begin
  select * into req from public.trip_requests where id = p_id for update;
  if not found or req.employee_id is distinct from public.current_employee_id() then
    raise exception 'FORBIDDEN';
  end if;
  if req.status <> 'pending' then
    raise exception 'ALREADY_DECIDED';
  end if;

  update public.trip_requests
  set status = 'cancelled', decided_at = now()
  where id = p_id;
end;
$$;

revoke execute on function public.decide_trip_request(uuid, boolean, text) from public, anon;
revoke execute on function public.cancel_trip_request(uuid) from public, anon;
grant execute on function public.decide_trip_request(uuid, boolean, text) to authenticated;
grant execute on function public.cancel_trip_request(uuid) to authenticated;
