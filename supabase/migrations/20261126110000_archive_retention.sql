-- F-22 Archyvavimas ir saugojimo terminai.
--
--  * Užbaigtos komandiruotės (apmokėtos, atmestos, atšauktos) po
--    archive_after_days dienų automatiškai archyvuojamos (pg_cron) —
--    nebesimato aktyviuose sąrašuose, bet lieka ataskaitose ir archyve.
--  * Saugojimo terminas retention_years (numatyta 10 m. — buhalterinės
--    apskaitos dokumentams) skaičiuojamas nuo grįžimo datos. Jam suėjus
--    admin gali komandiruotę su išlaidomis, kvitais ir priedais sunaikinti.
--    Sunaikinimas lieka veiksmų žurnale.

alter table public.organizations
  add column archive_after_days int not null default 90
    check (archive_after_days between 0 and 3650),
  add column retention_years int not null default 10
    check (retention_years between 1 and 50);

alter table public.trip_requests add column archived_at timestamptz;
create index on public.trip_requests (organization_id, archived_at);

-- Ar komandiruotė užbaigta (ją galima archyvuoti)
create function public.is_trip_finished(t public.trip_requests)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select t.status in ('rejected', 'cancelled')
      or (t.status = 'approved' and t.report_status = 'paid');
$$;

-- Ar suėjęs saugojimo terminas
create function public.is_retention_expired(t public.trip_requests)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select t.archived_at is not null
     and t.end_date + make_interval(years => o.retention_years) < now()
  from public.organizations o where o.id = t.organization_id;
$$;

revoke execute on function public.is_retention_expired(public.trip_requests) from public, anon;
grant execute on function public.is_retention_expired(public.trip_requests) to authenticated;

-- Kasdienis automatinis archyvavimas
create function public.archive_finished_trips()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  n int;
begin
  update public.trip_requests t
  set archived_at = now()
  from public.organizations o
  where o.id = t.organization_id
    and t.archived_at is null
    and public.is_trip_finished(t)
    and coalesce(t.paid_at, t.decided_at, t.created_at)
        < now() - make_interval(days => o.archive_after_days);
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke execute on function public.archive_finished_trips() from public, anon, authenticated;

select cron.schedule(
  'dkivs-daily-archive',
  '30 5 * * *',
  $$select public.archive_finished_trips()$$
);

-- Admin: archyvuoti / grąžinti iš archyvo rankiniu būdu
create function public.set_trip_archived(p_id uuid, p_archived boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.employees := public.require_admin();
  t public.trip_requests;
begin
  select * into t from public.trip_requests where id = p_id for update;
  if not found or t.organization_id <> me.organization_id then
    raise exception 'NOT_FOUND';
  end if;
  if p_archived and not public.is_trip_finished(t) then
    raise exception 'INVALID_STATE';
  end if;
  update public.trip_requests
  set archived_at = case when p_archived then coalesce(archived_at, now()) end
  where id = p_id;
end;
$$;

create function public.set_archive_policy(p_archive_after_days int, p_retention_years int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.employees := public.require_admin();
begin
  if p_archive_after_days is null or p_archive_after_days not between 0 and 3650
    or p_retention_years is null or p_retention_years not between 1 and 50
  then
    raise exception 'INVALID_INPUT';
  end if;
  update public.organizations
  set archive_after_days = p_archive_after_days, retention_years = p_retention_years
  where id = me.organization_id;
end;
$$;

-- Sunaikinti suėjus terminui (failus programėlė pašalina prieš tai)
create function public.purge_trip(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.employees := public.require_admin();
  t public.trip_requests;
begin
  select * into t from public.trip_requests where id = p_id for update;
  if not found or t.organization_id <> me.organization_id then
    raise exception 'NOT_FOUND';
  end if;
  if not public.is_retention_expired(t) then
    raise exception 'RETENTION_NOT_EXPIRED';
  end if;
  delete from public.trip_requests where id = p_id;
end;
$$;

revoke execute on function public.set_trip_archived(uuid, boolean) from public, anon;
revoke execute on function public.set_archive_policy(int, int) from public, anon;
revoke execute on function public.purge_trip(uuid) from public, anon;
grant execute on function public.set_trip_archived(uuid, boolean) to authenticated;
grant execute on function public.set_archive_policy(int, int) to authenticated;
grant execute on function public.purge_trip(uuid) to authenticated;

-- Admin gali ištrinti failus tik tų komandiruočių, kurių terminas suėjęs
create policy "Kvitai: sunaikinti suėjus terminui" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('receipts', 'attachments')
    and exists (
      select 1 from public.trip_requests t
      join public.employees e on e.auth_user_id = auth.uid()
        and e.status = 'active' and e.role = 'admin'
        and e.organization_id = t.organization_id
      where t.id::text = (storage.foldername(name))[2]
        and public.is_retention_expired(t)
    )
  );
