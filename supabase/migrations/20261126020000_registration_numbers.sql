-- F-13 Registracijos numeriai.
--
-- Kiekviena komandiruotė gauna unikalų, nekeičiamą numerį
-- „{įmonės kodas}-K-{metai}-{eilės nr.}“, pvz. BLT-K-2026-0007.
-- Numeracija atskira kiekvienai įmonei ir metams, be tarpų ir dublikatų.

create table public.registration_counters (
  organization_id uuid not null references public.organizations on delete cascade,
  year int not null,
  last_number int not null default 0,
  primary key (organization_id, year)
);

alter table public.registration_counters enable row level security;
revoke all on public.registration_counters from anon, authenticated;

alter table public.trip_requests add column reg_number text;

-- Kitas numeris (atominis: on conflict užrakina skaitiklio eilutę)
create function public.next_trip_reg_number(p_org uuid, p_year int)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  n int;
  org_code text;
begin
  insert into public.registration_counters as c (organization_id, year, last_number)
  values (p_org, p_year, 1)
  on conflict (organization_id, year)
    do update set last_number = c.last_number + 1
  returning last_number into n;

  select code into org_code from public.organizations where id = p_org;
  return format('%s-K-%s-%s', org_code, p_year, lpad(n::text, 4, '0'));
end;
$$;

revoke execute on function public.next_trip_reg_number(uuid, int) from public, anon, authenticated;

-- Esami prašymai sunumeruojami pagal sukūrimo laiką (be įrašų į žurnalą)
alter table public.trip_requests disable trigger audit_trip_requests;

do $$
declare
  r record;
begin
  for r in
    select id, organization_id, extract(year from created_at)::int as y
    from public.trip_requests
    order by created_at, id
  loop
    update public.trip_requests
      set reg_number = public.next_trip_reg_number(r.organization_id, r.y)
      where id = r.id;
  end loop;
end;
$$;

alter table public.trip_requests enable trigger audit_trip_requests;

alter table public.trip_requests
  alter column reg_number set not null,
  add constraint trip_requests_reg_number_key unique (reg_number);

-- Naujam prašymui numeris suteikiamas automatiškai, vėliau nekeičiamas.
-- Pavadinimas po before_trip_request_insert (trigeriai vykdomi abėcėlės
-- tvarka), kad organization_id jau būtų užpildytas.
create function public.set_trip_reg_number()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.reg_number := public.next_trip_reg_number(
      new.organization_id, extract(year from coalesce(new.created_at, now()))::int
    );
  else
    new.reg_number := old.reg_number;
  end if;
  return new;
end;
$$;

revoke execute on function public.set_trip_reg_number() from public, anon, authenticated;

create trigger set_trip_reg_number
  before insert or update on public.trip_requests
  for each row execute function public.set_trip_reg_number();
