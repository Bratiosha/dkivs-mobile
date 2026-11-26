-- F-05 PDF ir failų priedai.
--
--  * Kvitas gali būti ir PDF (pvz. el. sąskaita, bilietas).
--  * Komandiruotė turi priedus: kvietimas, darbotvarkė, bilietai, sutartys.
--    Juos gali įkelti visi, kas mato komandiruotę (darbuotojas, vadovas,
--    buhalteris), ištrinti — tik įkėlęs.

update storage.buckets
  set allowed_mime_types = array[
    'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif',
    'application/pdf'
  ]
  where id = 'receipts';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'attachments', 'attachments', false, 20971520,
  array[
    'application/pdf',
    'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain'
  ]
)
on conflict (id) do nothing;

create table public.trip_attachments (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trip_requests on delete cascade,
  uploaded_by uuid not null references public.employees,
  file_name text not null check (length(file_name) between 1 and 200),
  file_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  created_at timestamptz not null default now()
);

create index on public.trip_attachments (trip_id, created_at);

alter table public.trip_attachments enable row level security;

create policy "Priedai: matomi kartu su komandiruote" on public.trip_attachments
  for select to authenticated
  using (public.can_view_trip(trip_id));

-- Įkelti: kas mato komandiruotę, jei ji neatšaukta ir neatmesta
create policy "Priedai: pridėti" on public.trip_attachments
  for insert to authenticated
  with check (
    uploaded_by = public.current_employee_id()
    and public.can_view_trip(trip_id)
    and exists (
      select 1 from public.trip_requests t
      where t.id = trip_id and t.status not in ('cancelled', 'rejected')
    )
    -- Kelias: <organization_id>/<trip_id>/<failas>
    and split_part(file_path, '/', 2) = trip_id::text
  );

create policy "Priedai: ištrinti savo" on public.trip_attachments
  for delete to authenticated
  using (uploaded_by = public.current_employee_id());

revoke all on public.trip_attachments from anon, authenticated;
grant select, insert, delete on public.trip_attachments to authenticated;

-- Saugykla: kelias <organization_id>/<trip_id>/<failas>
create policy "Priedai: failai matomi kartu su komandiruote" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'attachments'
    and exists (
      select 1 from public.trip_requests t
      where t.id::text = (storage.foldername(name))[2]
        and public.can_view_trip(t.id)
    )
  );

create policy "Priedai: įkelti failą" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'attachments'
    and exists (
      select 1 from public.trip_requests t
      where t.id::text = (storage.foldername(name))[2]
        and t.organization_id::text = (storage.foldername(name))[1]
        and t.status not in ('cancelled', 'rejected')
        and public.can_view_trip(t.id)
    )
  );

create policy "Priedai: ištrinti savo failą" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'attachments'
    and exists (
      select 1 from public.trip_attachments a
      where a.file_path = storage.objects.name
        and a.uploaded_by = public.current_employee_id()
    )
  );

-- ---------------------------------------------------------------------------
-- Veiksmų žurnalas ir priedams
-- ---------------------------------------------------------------------------
alter table public.audit_log drop constraint audit_log_entity_type_check;
alter table public.audit_log add constraint audit_log_entity_type_check
  check (entity_type in (
    'trip_request', 'trip_expense', 'trip_attachment', 'employee', 'department'
  ));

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
  elsif tg_table_name in ('trip_expenses', 'trip_attachments') then
    entity := case tg_table_name
      when 'trip_expenses' then 'trip_expense' else 'trip_attachment' end;
    trip := (row_any ->> 'trip_id')::uuid;
    select organization_id into org from public.trip_requests where id = trip;
  elsif tg_table_name = 'departments' then
    entity := 'department';
    org := (row_any ->> 'organization_id')::uuid;
  else
    entity := 'employee';
    org := (row_any ->> 'organization_id')::uuid;
  end if;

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

create trigger audit_trip_attachments
  after insert or delete on public.trip_attachments
  for each row execute function public.log_change();
