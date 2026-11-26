-- F-09 Pranešimai programėlėje (be Firebase).
--
-- Pranešimus įrašo serveris (notify funkcija, vėliau — priminimai), gavėjas
-- mato tik savo ir gali juos pažymėti perskaitytais. Nauji pranešimai
-- ateina realiu laiku per Supabase Realtime.

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees on delete cascade,
  trip_id uuid references public.trip_requests on delete cascade,
  title text not null,
  body text not null default '',
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index on public.notifications (employee_id, created_at desc);
create index on public.notifications (employee_id) where read_at is null;

alter table public.notifications enable row level security;

create policy "Savo pranešimai" on public.notifications
  for select to authenticated
  using (employee_id = public.current_employee_id());

revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;

-- Pažymėti perskaitytais: p_ids null — visus savo
create function public.mark_notifications_read(p_ids uuid[] default null)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications
    set read_at = now()
    where employee_id = public.current_employee_id()
      and read_at is null
      and (p_ids is null or id = any (p_ids));
$$;

revoke execute on function public.mark_notifications_read(uuid[]) from public, anon;
grant execute on function public.mark_notifications_read(uuid[]) to authenticated;

-- Realtime (RLS taikoma ir čia — kiekvienas gauna tik savo)
alter publication supabase_realtime add table public.notifications;
