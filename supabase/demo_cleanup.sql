-- Pašalina demo duomenis, sukurtus scripts/demo-data/seed_demo.py.
-- Demo įrašų ID prasideda „de000000-“. Kvitų failai saugykloje lieka
-- (jų SQL'u ištrinti negalima) — po pakartotinio įkėlimo jie perrašomi.

begin;

alter table public.trip_requests disable trigger audit_trip_requests;
alter table public.trip_expenses disable trigger audit_trip_expenses;
alter table public.trip_attachments disable trigger audit_trip_attachments;
alter table public.employees disable trigger audit_employees;
alter table public.departments disable trigger audit_departments;

delete from public.notifications
  where trip_id::text like 'de000000-%' or employee_id::text like 'de000000-%';
delete from public.reminder_log where trip_id::text like 'de000000-%';
delete from public.audit_log
  where trip_id::text like 'de000000-%' or entity_id::text like 'de000000-%'
     or actor_id::text like 'de000000-%';
delete from public.trip_attachments where trip_id::text like 'de000000-%';
delete from public.trip_expenses where trip_id::text like 'de000000-%';
delete from public.trip_requests where id::text like 'de000000-%';
delete from public.push_tokens where employee_id::text like 'de000000-%';

delete from auth.users where id in (
  select auth_user_id from public.employees where id::text like 'de000000-%'
);
delete from public.employees where id::text like 'de000000-%';
delete from public.departments where id::text like 'de000000-%';

alter table public.trip_requests enable trigger audit_trip_requests;
alter table public.trip_expenses enable trigger audit_trip_expenses;
alter table public.trip_attachments enable trigger audit_trip_attachments;
alter table public.employees enable trigger audit_employees;
alter table public.departments enable trigger audit_departments;

commit;
