-- DKIVS pradinė schema: įmonės, padaliniai, darbuotojai, pakvietimai.
-- Paleiskite Supabase SQL Editor'iuje arba `supabase db push`.

-- ---------------------------------------------------------------------------
-- Lentelės
-- ---------------------------------------------------------------------------

create type public.user_role as enum ('employee', 'manager', 'finance', 'admin');
create type public.user_status as enum ('invited', 'active', 'disabled');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  -- Trumpas įmonės kodas, naudojamas pakvietimų koduose (pvz. BLT)
  code text not null unique
);

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  name text not null,
  unique (id, organization_id)
);

-- Darbuotoją sukuria administratorius. auth_user_id užpildomas, kai
-- darbuotojas aktyvuoja pakvietimą ir susikuria slaptažodį.
create table public.employees (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users on delete set null,
  organization_id uuid not null references public.organizations on delete cascade,
  department_id uuid not null,
  first_name text not null,
  last_name text not null,
  email text not null unique check (email = lower(email)),
  position text not null default '',
  role public.user_role not null default 'employee',
  status public.user_status not null default 'invited',
  created_at timestamptz not null default now(),
  -- Padalinys turi priklausyti tai pačiai įmonei
  foreign key (department_id, organization_id)
    references public.departments (id, organization_id)
);

create table public.invitations (
  code text primary key check (code = upper(code)),
  employee_id uuid not null references public.employees on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz
);

create index on public.departments (organization_id);
create index on public.employees (organization_id);
create index on public.invitations (employee_id);

-- ---------------------------------------------------------------------------
-- Prieiga (RLS): naudotojas mato tik savo įmonės duomenis
-- ---------------------------------------------------------------------------

-- security definer, kad politikos neiššauktų rekursijos per employees RLS
create function public.current_organization_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select organization_id
  from public.employees
  where auth_user_id = auth.uid() and status = 'active'
$$;

alter table public.organizations enable row level security;
alter table public.departments enable row level security;
alter table public.employees enable row level security;
alter table public.invitations enable row level security;

create policy "Savo įmonė" on public.organizations
  for select to authenticated
  using (id = public.current_organization_id());

create policy "Savo įmonės padaliniai" on public.departments
  for select to authenticated
  using (organization_id = public.current_organization_id());

create policy "Savo įmonės darbuotojai" on public.employees
  for select to authenticated
  using (organization_id = public.current_organization_id());

-- Atskirai: savo įrašą mato ir užblokuotas naudotojas (kad app parodytų priežastį)
create policy "Savo įrašas" on public.employees
  for select to authenticated
  using (auth_user_id = auth.uid());

-- invitations: politikų nėra — pasiekiama tik per funkcijas žemiau

revoke all on public.organizations, public.departments, public.employees, public.invitations
  from anon, authenticated;
grant select on public.organizations, public.departments, public.employees
  to authenticated;

-- ---------------------------------------------------------------------------
-- Pakvietimai
-- ---------------------------------------------------------------------------

-- Grąžina galiojantį pakvietimą arba meta klaidą su AppErrorCode pavadinimu
create function public.find_valid_invitation(p_code text)
returns public.invitations
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  inv public.invitations;
  emp_status public.user_status;
begin
  select * into inv from public.invitations where code = upper(trim(p_code));
  if not found then
    raise exception 'INVITE_NOT_FOUND';
  end if;
  if inv.used_at is not null then
    raise exception 'INVITE_USED';
  end if;
  if inv.expires_at < now() then
    raise exception 'INVITE_EXPIRED';
  end if;

  select status into emp_status from public.employees where id = inv.employee_id;
  if emp_status is distinct from 'invited' then
    raise exception 'INVITE_USED';
  end if;
  return inv;
end;
$$;

-- Ką darbuotojas mato prieš aktyvuodamas paskyrą (kviečiama neprisijungus)
create function public.get_invitation(p_code text)
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  inv public.invitations;
begin
  inv := public.find_valid_invitation(p_code);

  return (
    select json_build_object(
      'code', inv.code,
      'firstName', e.first_name,
      'lastName', e.last_name,
      'email', e.email,
      'position', e.position,
      'role', e.role,
      'organization', json_build_object('id', o.id, 'name', o.name, 'code', o.code),
      'department', json_build_object(
        'id', d.id, 'organizationId', d.organization_id, 'name', d.name
      )
    )
    from public.employees e
    join public.organizations o on o.id = e.organization_id
    join public.departments d on d.id = e.department_id
    where e.id = inv.employee_id
  );
end;
$$;

-- Kiekviena registracija (auth.signUp) privalo turėti galiojantį pakvietimo
-- kodą (raw_user_meta_data.invite_code), skirtą tam pačiam el. paštui.
-- Kitaip registracija atmetama — pašaliniai paskyros susikurti negali.
create function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  inv public.invitations;
begin
  inv := public.find_valid_invitation(new.raw_user_meta_data ->> 'invite_code');

  update public.employees
  set auth_user_id = new.id, status = 'active'
  where id = inv.employee_id and email = lower(new.email);
  if not found then
    raise exception 'INVITE_NOT_FOUND';
  end if;

  update public.invitations set used_at = now() where code = inv.code;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Funkcijos pagal nutylėjimą prieinamos visiems — paliekame tik tai, ko reikia
revoke execute on function public.current_organization_id() from public, anon;
revoke execute on function public.find_valid_invitation(text) from public, anon, authenticated;
revoke execute on function public.handle_new_auth_user() from public, anon, authenticated;
revoke execute on function public.get_invitation(text) from public;
grant execute on function public.current_organization_id() to authenticated;
grant execute on function public.get_invitation(text) to anon, authenticated;
