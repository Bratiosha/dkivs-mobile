-- Keli transporto būdai vienai komandiruotei (pvz. lėktuvas + traukinys).
-- transport (vienas) → transports (sąrašas, bent vienas). Esami prašymai
-- perkeliami be įrašų į veiksmų žurnalą.

alter table public.trip_requests add column transports public.transport_type[];

alter table public.trip_requests disable trigger audit_trip_requests;
update public.trip_requests set transports = array[transport];
alter table public.trip_requests enable trigger audit_trip_requests;

alter table public.trip_requests
  alter column transports set not null,
  add constraint trip_requests_transports_check
    check (cardinality(transports) between 1 and 5);

alter table public.trip_requests drop column transport;

create or replace function public.resubmit_trip_request(p_id uuid, p_data jsonb)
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
  if jsonb_typeof(p_data -> 'transports') <> 'array'
    or jsonb_array_length(p_data -> 'transports') = 0
  then
    raise exception 'INVALID_INPUT';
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
      transports = array(
        select distinct jsonb_array_elements_text(p_data -> 'transports')
      )::public.transport_type[],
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
