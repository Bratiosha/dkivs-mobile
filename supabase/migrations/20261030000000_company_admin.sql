-- Įmonių kūrimas ir darbuotojų valdymas.
--
-- 1) private.create_company(...) — nauja įmonė su padaliniais ir pirmu
--    administratoriumi. Kviečiama tik iš SQL Editor (supabase/new_company.sql),
--    programėlei nepasiekiama (private schema neeksponuojama per API).
-- 2) public.update_employee(...) — admin keičia darbuotojo rolę, padalinį,
--    būseną savo įmonėje.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Pagalbinės funkcijos
-- ---------------------------------------------------------------------------

-- Laikinas slaptažodis: 10 simbolių, be lengvai supainiojamų (0/O, 1/l/I),
-- bent viena didžioji, mažoji raidė ir skaitmuo.
-- Tokią pat logiką turi Edge Functions (supabase/functions/*).
create function private.generate_temp_password()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  upper_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  lower_chars text := 'abcdefghijkmnpqrstuvwxyz';
  digit_chars text := '23456789';
  all_chars text := upper_chars || lower_chars || digit_chars;
  pick text;
  result text := '';
begin
  loop
    result := '';
    for i in 1..10 loop
      pick := substr(all_chars, 1 + floor(random() * length(all_chars))::int, 1);
      result := result || pick;
    end loop;
    exit when result ~ '[A-Z]' and result ~ '[a-z]' and result ~ '[0-9]';
  end loop;
  return result;
end;
$$;

-- Supabase Auth paskyra su patvirtintu el. paštu (kaip seed.sql)
create function private.create_auth_user(p_email text, p_password text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid := gen_random_uuid();
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', new_id, 'authenticated', 'authenticated',
    lower(p_email), extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(),
    '', '', '', ''
  );

  insert into auth.identities (
    id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(), new_id, new_id::text, 'email',
    json_build_object('sub', new_id::text, 'email', lower(p_email), 'email_verified', true),
    now(), now(), now()
  );

  return new_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Nauja įmonė su pirmu administratoriumi
-- ---------------------------------------------------------------------------

create function private.create_company(
  p_name text,
  p_code text,
  p_departments text[],
  p_admin_department text,
  p_admin_first_name text,
  p_admin_last_name text,
  p_admin_email text,
  p_admin_position text default 'Sistemos administratorius'
)
returns table (company text, admin_email text, temp_password text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  org_id uuid;
  dep_name text;
  admin_dep_id uuid;
  auth_id uuid;
  password text := private.generate_temp_password();
begin
  if exists (select 1 from public.employees where email = lower(trim(p_admin_email))) then
    raise exception 'Darbuotojas su el. paštu % jau yra', p_admin_email;
  end if;
  if not (p_admin_department = any (p_departments)) then
    raise exception 'Admino padalinys „%“ turi būti padalinių sąraše', p_admin_department;
  end if;

  insert into public.organizations (name, code)
  values (trim(p_name), upper(trim(p_code)))
  returning id into org_id;

  foreach dep_name in array p_departments loop
    insert into public.departments (organization_id, name)
    values (org_id, trim(dep_name));
  end loop;

  select id into admin_dep_id from public.departments
  where organization_id = org_id and name = trim(p_admin_department);

  auth_id := private.create_auth_user(trim(p_admin_email), password);

  insert into public.employees (
    auth_user_id, organization_id, department_id, first_name, last_name,
    email, position, role, status, must_change_password
  ) values (
    auth_id, org_id, admin_dep_id, trim(p_admin_first_name), trim(p_admin_last_name),
    lower(trim(p_admin_email)), trim(p_admin_position), 'admin', 'active', true
  );

  return query select trim(p_name), lower(trim(p_admin_email)), password;
end;
$$;

revoke all on all functions in schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Darbuotojo rolės, padalinio, būsenos keitimas (tik admin, savo įmonėje)
-- ---------------------------------------------------------------------------

create function public.update_employee(
  p_id uuid,
  p_role public.user_role,
  p_department_id uuid,
  p_status public.user_status
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.employees;
  target public.employees;
begin
  select * into me from public.employees
  where auth_user_id = auth.uid() and status = 'active';
  if not found or me.role <> 'admin' then
    raise exception 'FORBIDDEN';
  end if;

  select * into target from public.employees where id = p_id for update;
  if not found or target.organization_id <> me.organization_id then
    raise exception 'NOT_FOUND';
  end if;
  -- Savęs keisti negalima — kad admin netyčia neužsirakintų
  if target.id = me.id then
    raise exception 'FORBIDDEN';
  end if;
  if p_status = 'invited' then
    raise exception 'INVALID_INPUT';
  end if;
  if not exists (
    select 1 from public.departments
    where id = p_department_id and organization_id = me.organization_id
  ) then
    raise exception 'INVALID_INPUT';
  end if;

  update public.employees
  set role = p_role, department_id = p_department_id, status = p_status
  where id = p_id;
end;
$$;

revoke execute on function public.update_employee(uuid, public.user_role, uuid, public.user_status)
  from public, anon;
grant execute on function public.update_employee(uuid, public.user_role, uuid, public.user_status)
  to authenticated;
