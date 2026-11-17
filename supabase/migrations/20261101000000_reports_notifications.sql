-- Išlaidų ataskaita ir push pranešimai.
--
-- Ataskaitos eiga (patvirtintai komandiruotei):
--   open       — darbuotojas pildo išlaidas ir kvitus
--   submitted  — pateikta buhalteriui; išlaidų keisti nebegalima
--   returned   — buhalteris grąžino su komentaru; darbuotojas taiso ir pateikia vėl
--   verified   — buhalteris patikrino
--   paid       — apmokėta
--
-- Tikrina finansai arba admin (savo įmonėje, ne savo komandiruotę).

create type public.report_status as enum (
  'open', 'submitted', 'returned', 'verified', 'paid'
);

alter table public.trip_requests
  add column report_status public.report_status not null default 'open',
  add column report_submitted_at timestamptz,
  add column report_reviewed_by uuid references public.employees,
  add column report_reviewed_at timestamptz,
  add column report_comment text,
  add column paid_at timestamptz;

create index on public.trip_requests (organization_id, report_status);

-- ---------------------------------------------------------------------------
-- Išlaidas keisti galima tik kol ataskaita nepateikta
-- ---------------------------------------------------------------------------

create function public.can_edit_trip_expenses(p_trip_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.trip_requests t
    where t.id = p_trip_id
      and t.employee_id = public.current_employee_id()
      and t.status = 'approved'
      and t.report_status in ('open', 'returned')
  )
$$;

revoke execute on function public.can_edit_trip_expenses(uuid) from public, anon;
grant execute on function public.can_edit_trip_expenses(uuid) to authenticated;

create or replace function public.set_trip_expense_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  trip public.trip_requests;
begin
  select * into trip from public.trip_requests where id = new.trip_id;
  if not found or trip.employee_id is distinct from public.current_employee_id() then
    raise exception 'FORBIDDEN';
  end if;
  if trip.status <> 'approved' then
    raise exception 'TRIP_NOT_APPROVED';
  end if;
  if trip.report_status not in ('open', 'returned') then
    raise exception 'REPORT_LOCKED';
  end if;

  new.employee_id := trip.employee_id;
  new.created_at := now();
  return new;
end;
$$;

drop policy "Ištrinti savo išlaidą" on public.trip_expenses;
create policy "Ištrinti savo išlaidą" on public.trip_expenses
  for delete to authenticated
  using (
    employee_id = public.current_employee_id()
    and public.can_edit_trip_expenses(trip_id)
  );

drop policy "Kvitai: įkelti prie savo patvirtintos komandiruotės" on storage.objects;
create policy "Kvitai: įkelti prie savo patvirtintos komandiruotės" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'receipts'
    and exists (
      select 1 from public.trip_requests t
      where t.id::text = (storage.foldername(name))[2]
        and t.organization_id::text = (storage.foldername(name))[1]
        and public.can_edit_trip_expenses(t.id)
    )
  );

drop policy "Kvitai: ištrinti savo" on storage.objects;
create policy "Kvitai: ištrinti savo" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'receipts'
    and exists (
      select 1 from public.trip_requests t
      where t.id::text = (storage.foldername(name))[2]
        and public.can_edit_trip_expenses(t.id)
    )
  );

-- ---------------------------------------------------------------------------
-- Ataskaitos pateikimas ir tikrinimas
-- ---------------------------------------------------------------------------

create function public.submit_trip_report(p_id uuid)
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
  if req.status <> 'approved' or req.report_status not in ('open', 'returned') then
    raise exception 'INVALID_STATE';
  end if;

  update public.trip_requests
  set report_status = 'submitted', report_submitted_at = now()
  where id = p_id;
end;
$$;

-- p_action: 'verify' (submitted → verified), 'return' (submitted → returned,
-- komentaras privalomas), 'pay' (verified → paid)
create function public.review_trip_report(
  p_id uuid, p_action text, p_comment text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.employees;
  req public.trip_requests;
  next_status public.report_status;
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

  if p_action = 'verify' and req.report_status = 'submitted' then
    next_status := 'verified';
  elsif p_action = 'return' and req.report_status = 'submitted' then
    if coalesce(trim(p_comment), '') = '' then
      raise exception 'COMMENT_REQUIRED';
    end if;
    next_status := 'returned';
  elsif p_action = 'pay' and req.report_status = 'verified' then
    next_status := 'paid';
  else
    raise exception 'INVALID_STATE';
  end if;

  update public.trip_requests
  set report_status = next_status,
      report_reviewed_by = me.id,
      report_reviewed_at = now(),
      -- Mokant komentaras nekeičiamas (lieka patikrinimo komentaras)
      report_comment = case when p_action = 'pay' then report_comment
                            else nullif(trim(p_comment), '') end,
      paid_at = case when next_status = 'paid' then now() else paid_at end
  where id = p_id;
end;
$$;

revoke execute on function public.submit_trip_report(uuid) from public, anon;
revoke execute on function public.review_trip_report(uuid, text, text) from public, anon;
grant execute on function public.submit_trip_report(uuid) to authenticated;
grant execute on function public.review_trip_report(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Push pranešimų adresai (Expo push token kiekvienam įrenginiui)
-- ---------------------------------------------------------------------------

create table public.push_tokens (
  token text primary key,
  employee_id uuid not null references public.employees on delete cascade,
  platform text not null,
  updated_at timestamptz not null default now()
);

create index on public.push_tokens (employee_id);

-- Lentelė pasiekiama tik per funkcijas žemiau ir Edge Function (secret raktu)
alter table public.push_tokens enable row level security;
revoke all on public.push_tokens from anon, authenticated;

-- Įrenginys priskiriamas prisijungusiam darbuotojui (jei telefonu anksčiau
-- naudojosi kitas darbuotojas — perrašoma)
create function public.register_push_token(p_token text, p_platform text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.current_employee_id();
begin
  if me is null then
    raise exception 'FORBIDDEN';
  end if;
  insert into public.push_tokens (token, employee_id, platform, updated_at)
  values (p_token, me, p_platform, now())
  on conflict (token) do update
    set employee_id = excluded.employee_id,
        platform = excluded.platform,
        updated_at = now();
end;
$$;

create function public.unregister_push_token(p_token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_tokens
  where token = p_token and employee_id = public.current_employee_id()
$$;

revoke execute on function public.register_push_token(text, text) from public, anon;
revoke execute on function public.unregister_push_token(text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;
grant execute on function public.unregister_push_token(text) to authenticated;
