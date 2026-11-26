-- F-19 Komandiruotės įsakymo generavimas, F-20 Dokumentų šablonai.
--
-- Įmonė (admin) redaguoja dokumentų šablonus su žymomis, pvz. {{darbuotojas}},
-- {{salis}}, {{pradzia}}. Programėlė iš patvirtintos komandiruotės ir šablono
-- sugeneruoja PDF (įsakymą, pažymėjimą). Šablono nėra — naudojamas
-- numatytasis iš programėlės.

create table public.document_templates (
  organization_id uuid not null references public.organizations on delete cascade,
  kind text not null check (kind in ('trip_order', 'trip_certificate')),
  title text not null check (length(title) between 1 and 200),
  body text not null check (length(body) between 1 and 20000),
  updated_by uuid references public.employees on delete set null,
  updated_at timestamptz not null default now(),
  primary key (organization_id, kind)
);

alter table public.document_templates enable row level security;

create policy "Savo įmonės šablonai" on public.document_templates
  for select to authenticated
  using (
    organization_id = (
      select organization_id from public.employees
      where auth_user_id = auth.uid() and status = 'active'
    )
  );

revoke all on public.document_templates from anon, authenticated;
grant select on public.document_templates to authenticated;

create function public.save_document_template(p_kind text, p_title text, p_body text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.employees := public.require_admin();
begin
  if p_kind not in ('trip_order', 'trip_certificate')
    or length(trim(coalesce(p_title, ''))) = 0 or length(p_title) > 200
    or length(trim(coalesce(p_body, ''))) = 0 or length(p_body) > 20000
  then
    raise exception 'INVALID_INPUT';
  end if;

  insert into public.document_templates (organization_id, kind, title, body, updated_by)
  values (me.organization_id, p_kind, trim(p_title), p_body, me.id)
  on conflict (organization_id, kind) do update
    set title = excluded.title, body = excluded.body,
        updated_by = excluded.updated_by, updated_at = now();
end;
$$;

-- Atkurti numatytąjį — tiesiog ištrinti įmonės šabloną
create function public.reset_document_template(p_kind text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.employees := public.require_admin();
begin
  delete from public.document_templates
  where organization_id = me.organization_id and kind = p_kind;
end;
$$;

revoke execute on function public.save_document_template(text, text, text) from public, anon;
revoke execute on function public.reset_document_template(text) from public, anon;
grant execute on function public.save_document_template(text, text, text) to authenticated;
grant execute on function public.reset_document_template(text) to authenticated;
