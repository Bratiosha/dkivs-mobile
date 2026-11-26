-- F-21 Terminai ir priminimai.
--
-- Terminai:
--  * išlaidų ataskaitą pateikti per N kalendorinių dienų po grįžimo
--    (organizations.report_deadline_days, numatyta 10);
--  * prašymą išspręsti iki išvykimo.
-- Kasdien (pg_cron) siunčiami priminimai į programėlės pranešimus:
--  * darbuotojui — likus 2 d. iki ataskaitos termino ir jį praleidus;
--  * tvirtinantiems — kai laukiantis prašymas prasideda per 2 d.
-- Kiekvienas priminimas siunčiamas vieną kartą (reminder_log).

alter table public.organizations
  add column report_deadline_days int not null default 10
    check (report_deadline_days between 1 and 90);

create function public.set_report_deadline_days(p_days int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.employees := public.require_admin();
begin
  if p_days is null or p_days < 1 or p_days > 90 then
    raise exception 'INVALID_INPUT';
  end if;
  update public.organizations set report_deadline_days = p_days
  where id = me.organization_id;
end;
$$;

revoke execute on function public.set_report_deadline_days(int) from public, anon;
grant execute on function public.set_report_deadline_days(int) to authenticated;

create table public.reminder_log (
  trip_id uuid not null references public.trip_requests on delete cascade,
  kind text not null,
  sent_at timestamptz not null default now(),
  primary key (trip_id, kind)
);

alter table public.reminder_log enable row level security;
revoke all on public.reminder_log from anon, authenticated;

-- Tvirtinantys: padalinio vadovai, jei jų nėra — įmonės admin
create function public.trip_approver_ids(p_trip public.trip_requests)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  with managers as (
    select id from public.employees
    where organization_id = p_trip.organization_id
      and department_id = p_trip.department_id
      and role = 'manager' and status = 'active'
      and id <> p_trip.employee_id
  )
  select id from managers
  union all
  select id from public.employees
  where organization_id = p_trip.organization_id
    and role = 'admin' and status = 'active'
    and id <> p_trip.employee_id
    and not exists (select 1 from managers);
$$;

revoke execute on function public.trip_approver_ids(public.trip_requests) from public, anon, authenticated;

create function public.send_due_reminders()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  t record;
  sent int := 0;
  today date := (now() at time zone 'Europe/Vilnius')::date;
  deadline date;
begin
  -- Ataskaitos terminas
  for t in
    select tr.*, o.report_deadline_days
    from public.trip_requests tr
    join public.organizations o on o.id = tr.organization_id
    where tr.status = 'approved'
      and tr.report_status in ('open', 'returned')
      and tr.end_date < today
  loop
    deadline := t.end_date + t.report_deadline_days;

    if today > deadline then
      insert into public.reminder_log (trip_id, kind) values (t.id, 'report_overdue')
        on conflict do nothing;
      if found then
        insert into public.notifications (employee_id, trip_id, title, body)
        values (t.employee_id, t.id, 'Praleistas ataskaitos terminas',
          format('%s — išlaidų ataskaitą reikėjo pateikti iki %s.',
                 t.destination, to_char(deadline, 'YYYY-MM-DD')));
        sent := sent + 1;
      end if;
    elsif deadline - today <= 2 then
      insert into public.reminder_log (trip_id, kind) values (t.id, 'report_due_soon')
        on conflict do nothing;
      if found then
        insert into public.notifications (employee_id, trip_id, title, body)
        values (t.employee_id, t.id, 'Artėja ataskaitos terminas',
          format('%s — pateikite išlaidų ataskaitą iki %s.',
                 t.destination, to_char(deadline, 'YYYY-MM-DD')));
        sent := sent + 1;
      end if;
    end if;
  end loop;

  -- Laukiantis prašymas, o išvykimas jau netrukus
  for t in
    select tr.* from public.trip_requests tr
    where tr.status = 'pending'
      and tr.start_date >= today
      and tr.start_date - today <= 2
  loop
    insert into public.reminder_log (trip_id, kind) values (t.id, 'approval_due')
      on conflict do nothing;
    if found then
      insert into public.notifications (employee_id, trip_id, title, body)
      select a, t.id, 'Laukia sprendimo prieš išvykimą',
        format('%s, %s — išvykimas %s, prašymas dar nepatvirtintas.',
               t.reg_number, t.destination, to_char(t.start_date, 'YYYY-MM-DD'))
      from public.trip_approver_ids(
        (select x from public.trip_requests x where x.id = t.id)
      ) as a;
      sent := sent + 1;
    end if;
  end loop;

  return sent;
end;
$$;

revoke execute on function public.send_due_reminders() from public, anon, authenticated;

-- Grąžinus ataskaitą taisyti — priminimai siunčiami iš naujo
create function public.reset_report_reminders()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.report_status = 'returned' and old.report_status <> 'returned' then
    delete from public.reminder_log
    where trip_id = new.id and kind in ('report_due_soon', 'report_overdue');
  end if;
  return null;
end;
$$;

revoke execute on function public.reset_report_reminders() from public, anon, authenticated;

create trigger reset_report_reminders
  after update of report_status on public.trip_requests
  for each row execute function public.reset_report_reminders();

-- Kasdien 07:00 Lietuvos laiku (05:00 UTC; vasarą 08:00)
create extension if not exists pg_cron;

select cron.schedule(
  'dkivs-daily-reminders',
  '0 5 * * *',
  $$select public.send_due_reminders()$$
);
