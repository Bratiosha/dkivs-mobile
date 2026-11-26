-- F-18 Padalinių valdymas: admin kuria, pervadina ir šalina padalinius.
-- Padalinio pakeitimai taip pat registruojami veiksmų žurnale (F-12).

-- ---------------------------------------------------------------------------
-- Pagalbinė: aktyvus prisijungusio admino įrašas arba FORBIDDEN
-- ---------------------------------------------------------------------------
create function public.require_admin()
returns public.employees
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me public.employees;
begin
  select * into me from public.employees
  where auth_user_id = auth.uid() and status = 'active';
  if not found or me.role <> 'admin' then
    raise exception 'FORBIDDEN';
  end if;
  return me;
end;
$$;

revoke execute on function public.require_admin() from public, anon, authenticated;

create function public.create_department(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.employees := public.require_admin();
  clean text := trim(coalesce(p_name, ''));
  new_id uuid;
begin
  if length(clean) < 2 or length(clean) > 80 then
    raise exception 'INVALID_INPUT';
  end if;
  if exists (
    select 1 from public.departments
    where organization_id = me.organization_id and lower(name) = lower(clean)
  ) then
    raise exception 'DEPARTMENT_EXISTS';
  end if;

  insert into public.departments (organization_id, name)
  values (me.organization_id, clean)
  returning id into new_id;
  return new_id;
end;
$$;

create function public.rename_department(p_id uuid, p_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.employees := public.require_admin();
  clean text := trim(coalesce(p_name, ''));
begin
  if length(clean) < 2 or length(clean) > 80 then
    raise exception 'INVALID_INPUT';
  end if;
  if not exists (
    select 1 from public.departments
    where id = p_id and organization_id = me.organization_id
  ) then
    raise exception 'NOT_FOUND';
  end if;
  if exists (
    select 1 from public.departments
    where organization_id = me.organization_id
      and lower(name) = lower(clean) and id <> p_id
  ) then
    raise exception 'DEPARTMENT_EXISTS';
  end if;

  update public.departments set name = clean where id = p_id;
end;
$$;

-- Šalinti galima tik tuščią padalinį (be darbuotojų ir komandiruočių)
create function public.delete_department(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.employees := public.require_admin();
begin
  if not exists (
    select 1 from public.departments
    where id = p_id and organization_id = me.organization_id
  ) then
    raise exception 'NOT_FOUND';
  end if;
  if exists (select 1 from public.employees where department_id = p_id)
    or exists (select 1 from public.trip_requests where department_id = p_id)
  then
    raise exception 'DEPARTMENT_NOT_EMPTY';
  end if;

  delete from public.departments where id = p_id;
end;
$$;

revoke execute on function public.create_department(text) from public, anon;
revoke execute on function public.rename_department(uuid, text) from public, anon;
revoke execute on function public.delete_department(uuid) from public, anon;
grant execute on function public.create_department(text) to authenticated;
grant execute on function public.rename_department(uuid, text) to authenticated;
grant execute on function public.delete_department(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Veiksmų žurnalas ir padaliniams
-- ---------------------------------------------------------------------------
alter table public.audit_log drop constraint audit_log_entity_type_check;
alter table public.audit_log add constraint audit_log_entity_type_check
  check (entity_type in ('trip_request', 'trip_expense', 'employee', 'department'));

create or replace function public.log_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  row_old jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  row_new jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  row_any jsonb := coalesce(row_new, row_old);
  entity text;
  org uuid;
  trip uuid;
begin
  if tg_op = 'UPDATE' and row_old = row_new then
    return null;
  end if;

  if tg_table_name = 'trip_requests' then
    entity := 'trip_request';
    org := (row_any ->> 'organization_id')::uuid;
    trip := (row_any ->> 'id')::uuid;
  elsif tg_table_name = 'trip_expenses' then
    entity := 'trip_expense';
    trip := (row_any ->> 'trip_id')::uuid;
    select organization_id into org from public.trip_requests where id = trip;
  elsif tg_table_name = 'departments' then
    entity := 'department';
    org := (row_any ->> 'organization_id')::uuid;
  else
    entity := 'employee';
    org := (row_any ->> 'organization_id')::uuid;
  end if;

  -- Įmonė jau ištrinta — nebėra kur registruoti
  if org is null or not exists (select 1 from public.organizations where id = org) then
    return null;
  end if;

  insert into public.audit_log
    (organization_id, trip_id, entity_type, entity_id, action, actor_id, old_data, new_data)
  values
    (org, trip, entity, (row_any ->> 'id')::uuid, lower(tg_op),
     public.current_employee_id(), row_old, row_new);
  return null;
end;
$$;

create trigger audit_departments
  after insert or update or delete on public.departments
  for each row execute function public.log_change();
