-- F-12 Veiksmų istorija ir auditas, F-17 Versijų valdymas.
--
-- Kiekvienas komandiruotės, išlaidos ar darbuotojo įrašo pakeitimas
-- automatiškai (trigeriu) įrašomas į audit_log: kas, kada, koks veiksmas,
-- visa įrašo būsena prieš ir po. Iš to programėlė rodo istoriją, pakeistus
-- laukus ir versijas. Žurnalo keisti ar trinti negalima niekam.

create table public.audit_log (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations on delete cascade,
  -- Su kuria komandiruote susijęs įrašas (prašymas ar jo išlaida); null — kita
  trip_id uuid,
  entity_type text not null check (entity_type in ('trip_request', 'trip_expense', 'employee')),
  entity_id uuid not null,
  action text not null check (action in ('insert', 'update', 'delete')),
  -- null — sistemos veiksmas (pvz. serverio funkcija)
  actor_id uuid references public.employees on delete set null,
  created_at timestamptz not null default now(),
  old_data jsonb,
  new_data jsonb
);

create index on public.audit_log (trip_id, created_at);
create index on public.audit_log (organization_id, created_at desc);
create index on public.audit_log (entity_type, entity_id, created_at);

-- Bendras trigeris visoms stebimoms lentelėms
create function public.log_change()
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
  -- Nieko nepasikeitė — neregistruojama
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
  else
    entity := 'employee';
    org := (row_any ->> 'organization_id')::uuid;
  end if;

  -- Įrašas jau ištrintas kartu su įmone — nebėra kur registruoti
  if org is null then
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

create trigger audit_trip_requests
  after insert or update or delete on public.trip_requests
  for each row execute function public.log_change();

create trigger audit_trip_expenses
  after insert or update or delete on public.trip_expenses
  for each row execute function public.log_change();

create trigger audit_employees
  after insert or update or delete on public.employees
  for each row execute function public.log_change();

-- ---------------------------------------------------------------------------
-- Prieiga: komandiruotės istoriją mato tie, kas mato komandiruotę;
-- visą įmonės žurnalą — tik admin. Rašo tik trigeris.
-- ---------------------------------------------------------------------------

alter table public.audit_log enable row level security;

create policy "Komandiruotės istorija" on public.audit_log
  for select to authenticated
  using (trip_id is not null and public.can_view_trip(trip_id));

create policy "Įmonės žurnalas adminui" on public.audit_log
  for select to authenticated
  using (
    exists (
      select 1 from public.employees e
      where e.auth_user_id = auth.uid()
        and e.status = 'active'
        and e.role = 'admin'
        and e.organization_id = audit_log.organization_id
    )
  );

revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;

revoke execute on function public.log_change() from public, anon, authenticated;
