-- F-15 Paprasti konfigūruojami tvirtinimo maršrutai.
--
-- Įmonė (admin) nustato:
--   approval_threshold    — nuo kokios planuotos sumos reikia antro
--                           patvirtinimo (null — visada vienas žingsnis);
--   second_approver_role  — kas tvirtina antrame žingsnyje: admin arba
--                           buhalteris (finance). Admin gali visada.
-- Maršrutas: padalinio vadovas (ar admin) → [jei suma ≥ ribos] antras
-- tvirtintojas → patvirtinta. Atmesti ar grąžinti gali bet kuris žingsnis.

alter table public.organizations
  add column approval_threshold numeric(12, 2)
    check (approval_threshold is null or approval_threshold >= 0),
  add column second_approver_role public.user_role not null default 'admin'
    check (second_approver_role in ('admin', 'finance'));

alter table public.trip_requests
  add column first_approved_by uuid references public.employees on delete set null,
  add column first_approved_at timestamptz;

create function public.set_approval_route(p_threshold numeric, p_role public.user_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.employees := public.require_admin();
begin
  if (p_threshold is not null and (p_threshold < 0 or p_threshold > 9999999999))
    or p_role not in ('admin', 'finance')
  then
    raise exception 'INVALID_INPUT';
  end if;
  update public.organizations
  set approval_threshold = round(p_threshold, 2), second_approver_role = p_role
  where id = me.organization_id;
end;
$$;

revoke execute on function public.set_approval_route(numeric, public.user_role) from public, anon;
grant execute on function public.set_approval_route(numeric, public.user_role) to authenticated;

-- Ar darbuotojas gali spręsti dabartiniame prašymo žingsnyje
create function public.can_decide_trip(me public.employees, req public.trip_requests)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  org public.organizations;
begin
  if me.id is null or req.employee_id = me.id
    or me.organization_id <> req.organization_id then
    return false;
  end if;
  if req.first_approved_by is null then
    return (me.role = 'manager' and me.department_id = req.department_id)
        or me.role = 'admin';
  end if;
  select * into org from public.organizations where id = req.organization_id;
  return me.id <> req.first_approved_by
     and (me.role = 'admin' or me.role = org.second_approver_role);
end;
$$;

revoke execute on function public.can_decide_trip(public.employees, public.trip_requests)
  from public, anon, authenticated;

create or replace function public.decide_trip_request(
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
  org public.organizations;
  needs_second boolean;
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
  if req.status <> 'pending' then
    raise exception 'ALREADY_DECIDED';
  end if;
  if not public.can_decide_trip(me, req) then
    raise exception 'FORBIDDEN';
  end if;
  if not p_approve and coalesce(trim(p_comment), '') = '' then
    raise exception 'COMMENT_REQUIRED';
  end if;

  select * into org from public.organizations where id = req.organization_id;
  needs_second := p_approve
    and req.first_approved_by is null
    and org.approval_threshold is not null
    and coalesce(req.estimated_cost, 0) >= org.approval_threshold
    -- Pirmas tvirtintojas pats yra antro žingsnio tvirtintojas — užtenka
    and me.role <> 'admin'
    and me.role <> org.second_approver_role;

  if needs_second then
    update public.trip_requests
    set first_approved_by = me.id,
        first_approved_at = now(),
        decision_comment = nullif(trim(p_comment), '')
    where id = p_id;
    return;
  end if;

  update public.trip_requests
  set status = case when p_approve then 'approved'::public.trip_status
                    else 'rejected'::public.trip_status end,
      decided_by = me.id,
      decided_at = now(),
      decision_comment = coalesce(nullif(trim(p_comment), ''),
                                  case when p_approve then decision_comment end)
  where id = p_id;
end;
$$;

create or replace function public.return_trip_request(p_id uuid, p_comment text)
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
  if req.status <> 'pending' then
    raise exception 'ALREADY_DECIDED';
  end if;
  if not public.can_decide_trip(me, req) then
    raise exception 'FORBIDDEN';
  end if;
  if coalesce(trim(p_comment), '') = '' then
    raise exception 'COMMENT_REQUIRED';
  end if;

  update public.trip_requests
  set status = 'returned',
      decided_by = me.id,
      decided_at = now(),
      decision_comment = trim(p_comment)
  where id = p_id;
end;
$$;

-- Pirmas patvirtinimas nebegalioja, kai prašymas grąžinamas, atmetamas,
-- atšaukiamas ar pakeičiamas jo turinys
create function public.reset_first_approval()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.first_approved_by is not null and (
    new.status in ('returned', 'rejected', 'cancelled')
    or (old.status = 'returned' and new.status = 'pending')
    or (old.destination, old.country, old.start_date, old.end_date,
        old.cost_transport, old.cost_accommodation, old.cost_other)
       is distinct from
       (new.destination, new.country, new.start_date, new.end_date,
        new.cost_transport, new.cost_accommodation, new.cost_other)
  ) then
    new.first_approved_by := null;
    new.first_approved_at := null;
  end if;
  return new;
end;
$$;

revoke execute on function public.reset_first_approval() from public, anon, authenticated;

create trigger reset_first_approval
  before update on public.trip_requests
  for each row execute function public.reset_first_approval();
