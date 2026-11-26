-- F-02. Prašymo grąžinimas tikslinti.
--
-- Vadovas / admin, užuot atmetęs, gali grąžinti prašymą darbuotojui su
-- komentaru, ką pataisyti. Darbuotojas pataiso tą patį prašymą ir pateikia
-- iš naujo — jis vėl laukia sprendimo. Laukiantį prašymą darbuotojas gali
-- redaguoti ir prieš sprendimą.

alter type public.trip_status add value if not exists 'returned' after 'pending';

-- Vadovas / admin grąžina tikslinti (tos pačios teisės kaip tvirtinant)
create function public.return_trip_request(p_id uuid, p_comment text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.employees;
  req public.trip_requests;
begin
  select * into me from public.employees
  where auth_user_id = auth.uid() and status = 'active';
  if not found then
    raise exception 'FORBIDDEN';
  end if;

  select * into req from public.trip_requests where id = p_id for update;
  if not found then
    raise exception 'NOT_FOUND';
  end if;

  if req.employee_id = me.id
    or not (
      (me.role = 'manager' and me.department_id = req.department_id)
      or (me.role = 'admin' and me.organization_id = req.organization_id)
    )
  then
    raise exception 'FORBIDDEN';
  end if;

  if req.status <> 'pending' then
    raise exception 'ALREADY_DECIDED';
  end if;
  if coalesce(trim(p_comment), '') = '' then
    raise exception 'COMMENT_REQUIRED';
  end if;

  update public.trip_requests
  set status = 'returned',
      decided_by = me.id,
      decided_at = now(),
      decision_comment = trim(p_comment)
  where id = p_id;
end;
$$;

-- Darbuotojas pataiso savo laukiantį ar grąžintą prašymą ir pateikia iš
-- naujo. Keičiami tik prašymo laukai; būsena grįžta į „laukia sprendimo“.
-- Vadovo komentaras paliekamas — matyti, kas buvo prašyta pataisyti.
create function public.resubmit_trip_request(p_id uuid, p_data jsonb)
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
  if req.status not in ('pending', 'returned') then
    raise exception 'ALREADY_DECIDED';
  end if;

  update public.trip_requests
  set destination = p_data ->> 'destination',
      country = p_data ->> 'country',
      purpose = p_data ->> 'purpose',
      description = p_data ->> 'description',
      host_organization = coalesce(p_data ->> 'host_organization', ''),
      expected_results = coalesce(p_data ->> 'expected_results', ''),
      start_date = (p_data ->> 'start_date')::date,
      end_date = (p_data ->> 'end_date')::date,
      transport = (p_data ->> 'transport')::public.transport_type,
      accommodation_needed = coalesce((p_data ->> 'accommodation_needed')::boolean, false),
      advance_needed = coalesce((p_data ->> 'advance_needed')::boolean, false),
      substitute = coalesce(p_data ->> 'substitute', ''),
      cost_transport = nullif(p_data ->> 'cost_transport', '')::numeric,
      cost_accommodation = nullif(p_data ->> 'cost_accommodation', '')::numeric,
      cost_other = nullif(p_data ->> 'cost_other', '')::numeric,
      notes = coalesce(p_data ->> 'notes', ''),
      status = 'pending',
      decided_by = null,
      decided_at = null
  where id = p_id;
end;
$$;

-- Atšaukti galima ir grąžintą prašymą
create or replace function public.cancel_trip_request(p_id uuid)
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
  if req.status not in ('pending', 'returned') then
    raise exception 'ALREADY_DECIDED';
  end if;

  update public.trip_requests
  set status = 'cancelled', decided_at = now()
  where id = p_id;
end;
$$;

revoke execute on function public.return_trip_request(uuid, text) from public, anon;
revoke execute on function public.resubmit_trip_request(uuid, jsonb) from public, anon;
grant execute on function public.return_trip_request(uuid, text) to authenticated;
grant execute on function public.resubmit_trip_request(uuid, jsonb) to authenticated;
