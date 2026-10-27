-- Komandiruočių prašymai (SR-01).
-- Darbuotojas pateikia prašymą; jis matomas pačiam darbuotojui, jo padalinio
-- vadovui ir įmonės admin / finansų darbuotojams. Tvirtinimas — vėlesniame etape.

create type public.trip_status as enum ('pending', 'approved', 'rejected', 'cancelled');
create type public.transport_type as enum (
  'own_car', 'company_car', 'plane', 'public_transport', 'other'
);

create table public.trip_requests (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees on delete cascade,
  organization_id uuid not null references public.organizations on delete cascade,
  department_id uuid not null references public.departments,
  destination text not null check (length(trim(destination)) > 0),
  purpose text not null check (length(trim(purpose)) > 0),
  start_date date not null,
  end_date date not null,
  transport public.transport_type not null,
  estimated_cost numeric(10, 2) check (estimated_cost >= 0),
  notes text not null default '',
  status public.trip_status not null default 'pending',
  decided_by uuid references public.employees,
  decided_at timestamptz,
  decision_comment text,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create index on public.trip_requests (employee_id, created_at desc);
create index on public.trip_requests (department_id, status);
create index on public.trip_requests (organization_id);

-- ---------------------------------------------------------------------------
-- Savininkas nustatomas serveryje — klientas negali pateikti prašymo kito
-- vardu ar iškart „patvirtinto“.
-- ---------------------------------------------------------------------------

create function public.set_trip_request_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  emp public.employees;
begin
  select * into emp
  from public.employees
  where auth_user_id = auth.uid() and status = 'active';
  if not found then
    raise exception 'FORBIDDEN';
  end if;

  new.employee_id := emp.id;
  new.organization_id := emp.organization_id;
  new.department_id := emp.department_id;
  new.status := 'pending';
  new.decided_by := null;
  new.decided_at := null;
  new.decision_comment := null;
  new.created_at := now();
  return new;
end;
$$;

create trigger before_trip_request_insert
  before insert on public.trip_requests
  for each row execute function public.set_trip_request_owner();

-- ---------------------------------------------------------------------------
-- Prieiga (RLS)
-- ---------------------------------------------------------------------------

create function public.current_employee_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.employees where auth_user_id = auth.uid() and status = 'active'
$$;

-- Savo prašymai; vadovas — savo padalinio; admin ir finansai — visos įmonės
create function public.can_view_trip_request(
  p_employee_id uuid, p_organization_id uuid, p_department_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.employees e
    where e.auth_user_id = auth.uid()
      and e.status = 'active'
      and (
        e.id = p_employee_id
        or (e.role = 'manager' and e.department_id = p_department_id)
        or (e.role in ('admin', 'finance') and e.organization_id = p_organization_id)
      )
  )
$$;

alter table public.trip_requests enable row level security;

create policy "Pateikti savo prašymą" on public.trip_requests
  for insert to authenticated
  with check (employee_id = public.current_employee_id());

create policy "Matomi prašymai" on public.trip_requests
  for select to authenticated
  using (public.can_view_trip_request(employee_id, organization_id, department_id));

revoke all on public.trip_requests from anon, authenticated;
grant select, insert on public.trip_requests to authenticated;

revoke execute on function public.set_trip_request_owner() from public, anon, authenticated;
revoke execute on function public.current_employee_id() from public, anon;
revoke execute on function public.can_view_trip_request(uuid, uuid, uuid) from public, anon;
grant execute on function public.current_employee_id() to authenticated;
grant execute on function public.can_view_trip_request(uuid, uuid, uuid) to authenticated;
