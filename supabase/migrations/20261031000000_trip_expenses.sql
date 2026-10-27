-- Faktinės komandiruotės išlaidos su kvitų nuotraukomis.
--
-- Darbuotojas prie PATVIRTINTOS savo komandiruotės prideda išlaidas ir
-- nufotografuotą kvitą. Išlaidas ir kvitus mato tie patys, kas mato prašymą:
-- darbuotojas, jo padalinio vadovas, įmonės admin ir finansai.
--
-- Kvitai saugomi privačiame Storage bucket'e „receipts“:
--   receipts/<organization_id>/<trip_id>/<atsitiktinis>.jpg

create type public.expense_category as enum (
  'transport', 'fuel', 'accommodation', 'meals', 'other'
);

create table public.trip_expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trip_requests on delete cascade,
  employee_id uuid not null references public.employees on delete cascade,
  category public.expense_category not null,
  amount numeric(10, 2) not null check (amount > 0),
  spent_on date not null,
  description text not null default '',
  receipt_path text,
  created_at timestamptz not null default now()
);

create index on public.trip_expenses (trip_id, spent_on);

-- ---------------------------------------------------------------------------
-- Pridėti galima tik prie savo patvirtintos komandiruotės
-- ---------------------------------------------------------------------------

create function public.set_trip_expense_owner()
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

  new.employee_id := trip.employee_id;
  new.created_at := now();
  return new;
end;
$$;

create trigger before_trip_expense_insert
  before insert on public.trip_expenses
  for each row execute function public.set_trip_expense_owner();

-- Ar prisijungęs naudotojas mato komandiruotę (tos pačios taisyklės kaip prašymui)
create function public.can_view_trip(p_trip_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.trip_requests t
    where t.id = p_trip_id
      and public.can_view_trip_request(t.employee_id, t.organization_id, t.department_id)
  )
$$;

alter table public.trip_expenses enable row level security;

create policy "Matomos išlaidos" on public.trip_expenses
  for select to authenticated
  using (public.can_view_trip(trip_id));

create policy "Pridėti savo išlaidą" on public.trip_expenses
  for insert to authenticated
  with check (employee_id = public.current_employee_id());

create policy "Ištrinti savo išlaidą" on public.trip_expenses
  for delete to authenticated
  using (employee_id = public.current_employee_id());

revoke all on public.trip_expenses from anon, authenticated;
grant select, insert, delete on public.trip_expenses to authenticated;

revoke execute on function public.set_trip_expense_owner() from public, anon, authenticated;
revoke execute on function public.can_view_trip(uuid) from public, anon;
grant execute on function public.can_view_trip(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Kvitų saugykla
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'receipts', 'receipts', false, 10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
on conflict (id) do nothing;

-- Kelias: <organization_id>/<trip_id>/<failas>
create policy "Kvitai: matomi kartu su komandiruote" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'receipts'
    and exists (
      select 1 from public.trip_requests t
      where t.id::text = (storage.foldername(name))[2]
        and public.can_view_trip(t.id)
    )
  );

create policy "Kvitai: įkelti prie savo patvirtintos komandiruotės" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'receipts'
    and exists (
      select 1 from public.trip_requests t
      where t.id::text = (storage.foldername(name))[2]
        and t.organization_id::text = (storage.foldername(name))[1]
        and t.employee_id = public.current_employee_id()
        and t.status = 'approved'
    )
  );

create policy "Kvitai: ištrinti savo" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'receipts'
    and exists (
      select 1 from public.trip_requests t
      where t.id::text = (storage.foldername(name))[2]
        and t.employee_id = public.current_employee_id()
    )
  );
