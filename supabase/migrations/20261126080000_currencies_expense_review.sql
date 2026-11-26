-- F-07 Valiutos ir grąžinimas pagal įrašą.
--
--  * Išlaida gali būti užsienio valiuta: saugoma originali suma, valiuta ir
--    kursas (ECB / Lietuvos banko, 1 EUR = x valiutos); amount — eurais,
--    pagal jį skaičiuojamos visos sumos.
--  * Buhalteris gali pažymėti konkrečią išlaidą su komentaru („kvitas
--    neįskaitomas“) ir grąžinti ataskaitą — darbuotojas mato, ką taisyti.

alter table public.trip_expenses
  add column currency char(3) not null default 'EUR' check (currency ~ '^[A-Z]{3}$'),
  add column amount_original numeric(12, 2) check (amount_original > 0),
  add column exchange_rate numeric(14, 6) check (exchange_rate > 0),
  add column review_comment text,
  add column flagged_by uuid references public.employees on delete set null,
  add column flagged_at timestamptz,
  add constraint trip_expenses_foreign_currency_check check (
    currency = 'EUR'
    or (amount_original is not null and exchange_rate is not null)
  );

-- Pažymėti / atžymėti išlaidą (p_comment null ar tuščias — atžymėti)
create function public.flag_trip_expense(p_id uuid, p_comment text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.employees;
  req public.trip_requests;
  clean text := nullif(trim(coalesce(p_comment, '')), '');
begin
  select * into me from public.employees
  where auth_user_id = auth.uid() and status = 'active';
  if not found or me.role not in ('finance', 'admin') then
    raise exception 'FORBIDDEN';
  end if;

  select t.* into req from public.trip_requests t
  join public.trip_expenses e on e.trip_id = t.id
  where e.id = p_id;
  if not found or req.organization_id <> me.organization_id then
    raise exception 'NOT_FOUND';
  end if;
  if req.employee_id = me.id then
    raise exception 'FORBIDDEN';
  end if;
  if req.report_status <> 'submitted' then
    raise exception 'INVALID_STATE';
  end if;
  if clean is not null and length(clean) > 500 then
    raise exception 'INVALID_INPUT';
  end if;

  update public.trip_expenses
  set review_comment = clean,
      flagged_by = case when clean is null then null else me.id end,
      flagged_at = case when clean is null then null else now() end
  where id = p_id;
end;
$$;

revoke execute on function public.flag_trip_expense(uuid, text) from public, anon;
grant execute on function public.flag_trip_expense(uuid, text) to authenticated;

-- Ataskaitos peržiūra: grąžinant užtenka pažymėtų įrašų (komentaras
-- nebūtinas); patikrinus — žymos nuimamos.
create or replace function public.review_trip_report(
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
    if coalesce(trim(p_comment), '') = ''
      and not exists (
        select 1 from public.trip_expenses
        where trip_id = p_id and review_comment is not null
      )
    then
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
      report_comment = case when p_action = 'pay' then report_comment
                            else nullif(trim(p_comment), '') end,
      paid_at = case when next_status = 'paid' then now() else paid_at end
  where id = p_id;

  if next_status = 'verified' then
    update public.trip_expenses
    set review_comment = null, flagged_by = null, flagged_at = null
    where trip_id = p_id and review_comment is not null;
  end if;
end;
$$;
