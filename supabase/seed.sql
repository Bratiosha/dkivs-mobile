-- Testiniai duomenys. Paleiskite po abiejų migracijų.
-- Galima leisti pakartotinai: esami įrašai praleidžiami.
--
-- Kiekvienam darbuotojui sukuriama paskyra su laikinu slaptažodžiu
-- Laikinas123 — prisijungus programėlė paprašys jį pakeisti.

insert into public.organizations (id, name, code) values
  ('00000000-0000-0000-0000-0000000000a1', 'UAB Baltijos logistika', 'BLT'),
  ('00000000-0000-0000-0000-0000000000a2', 'UAB Jūrų technika', 'JRT')
on conflict do nothing;

insert into public.departments (id, organization_id, name) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000a1', 'Pardavimų skyrius'),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000a1', 'IT skyrius'),
  ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000a1', 'Finansų skyrius'),
  ('00000000-0000-0000-0000-0000000000d4', '00000000-0000-0000-0000-0000000000a2', 'Inžinerijos skyrius')
on conflict do nothing;

insert into public.employees
  (id, organization_id, department_id, first_name, last_name, email, position, role)
values
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d1',
   'Jonas', 'Petraitis', 'jonas@baltlog.lt', 'Pardavimų vadybininkas', 'employee'),
  ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d1',
   'Rūta', 'Kazlauskienė', 'ruta@baltlog.lt', 'Pardavimų skyriaus vadovė', 'manager'),
  ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d3',
   'Eglė', 'Vaitkutė', 'egle@baltlog.lt', 'Buhalterė', 'finance'),
  ('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d2',
   'Admin', 'Baltlog', 'admin@baltlog.lt', 'Sistemos administratorius', 'admin'),
  ('00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000d4',
   'Tomas', 'Jankauskas', 'tomas@jurutech.lt', 'Inžinierius', 'employee'),
  ('00000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d2',
   'Mantas', 'Jonaitis', 'mantas@baltlog.lt', 'Programuotojas', 'employee')
on conflict do nothing;

-- Auth paskyros darbuotojams, kurie jos dar neturi.
-- Programėlėje tą patį daro Edge Function create-employee (per Admin API).
do $$
declare
  emp record;
  new_id uuid;
begin
  for emp in
    select id, email from public.employees where auth_user_id is null
  loop
    new_id := gen_random_uuid();

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000', new_id, 'authenticated', 'authenticated',
      emp.email, extensions.crypt('Laikinas123', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(),
      '', '', '', ''
    );

    insert into auth.identities (
      id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
    ) values (
      gen_random_uuid(), new_id, new_id::text, 'email',
      json_build_object('sub', new_id::text, 'email', emp.email, 'email_verified', true),
      now(), now(), now()
    );

    update public.employees
    set auth_user_id = new_id, status = 'active', must_change_password = true
    where id = emp.id;
  end loop;
end;
$$;
