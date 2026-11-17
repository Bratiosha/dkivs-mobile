-- Dienpinigiai.
--
-- Maksimalūs dienpinigių dydžiai pagal LR Vyriausybės 2004-04-29 nutarimą
-- Nr. 526 „Dėl dienpinigių ir kitų komandiruočių išlaidų apmokėjimo“
-- (2023-06-28 nutarimo Nr. 504 redakcija, galioja nuo 2023-08-01).
-- Pasikeitus nutarimui — atnaujinkite lentelę (update ... set amount = ...).
--
-- Skaičiavimas: komandiruotės dienos (įskaitant išvykimo ir grįžimo dieną)
-- × šalies norma. Šalies nėra sąraše — taikoma „Kita valstybė“.
-- Pateikiant ataskaitą dienpinigiai užfiksuojami (per_diem_*), kad vėlesnis
-- normų pakeitimas nepakeistų jau pateiktų ataskaitų.

create table public.per_diem_rates (
  -- Trumpas pavadinimas, saugomas trip_requests.country
  country text primary key,
  official_name text not null,
  amount numeric(6, 2) not null check (amount > 0),
  -- Taikoma šalims, kurių sąraše nėra
  is_fallback boolean not null default false
);

alter table public.per_diem_rates enable row level security;
create policy "Normos matomos visiems prisijungusiems" on public.per_diem_rates
  for select to authenticated using (true);
revoke all on public.per_diem_rates from anon, authenticated;
grant select on public.per_diem_rates to authenticated;

insert into public.per_diem_rates (country, official_name, amount) values
  ('Afganistanas', 'Afganistano Islamo Respublika', 33),
  ('Airija', 'Airija', 69),
  ('Albanija', 'Albanijos Respublika', 33),
  ('Alžyras', 'Alžyro Liaudies Demokratinė Respublika', 57),
  ('Andora', 'Andoros Kunigaikštystė', 46),
  ('Angola', 'Angolos Respublika', 70),
  ('Argentina', 'Argentinos Respublika', 50),
  ('Armėnija', 'Armėnijos Respublika', 47),
  ('Australija', 'Australija', 50),
  ('Austrija', 'Austrijos Respublika', 69),
  ('Azerbaidžanas', 'Azerbaidžano Respublika', 47),
  ('Bahamos', 'Bahamų Sandrauga', 50),
  ('Bahreinas', 'Bahreino Karalystė', 60),
  ('Baltarusija', 'Baltarusijos Respublika', 60),
  ('Bangladešas', 'Bangladešo Liaudies Respublika', 33),
  ('Belgija', 'Belgijos Karalystė', 61),
  ('Bosnija ir Hercegovina', 'Bosnija ir Hercegovina', 43),
  ('Botsvana', 'Botsvanos Respublika', 33),
  ('Brazilija', 'Brazilijos Federacinė Respublika', 43),
  ('Brunėjus', 'Brunėjaus Darusalamas', 40),
  ('Bulgarija', 'Bulgarijos Respublika', 39),
  ('Burkina Fasas', 'Burkina Fasas', 37),
  ('Butanas', 'Butano Karalystė', 33),
  ('Čekija', 'Čekijos Respublika', 50),
  ('Čilė', 'Čilės Respublika', 47),
  ('Danija', 'Danijos Karalystė', 80),
  ('Dramblio Kaulo Krantas', 'Dramblio Kaulo Kranto Respublika', 40),
  ('Egiptas', 'Egipto Arabų Respublika', 50),
  ('Ekvadoras', 'Ekvadoro Respublika', 33),
  ('Estija', 'Estijos Respublika', 47),
  ('Etiopija', 'Etiopijos Federacinė Demokratinė Respublika', 33),
  ('Filipinai', 'Filipinų Respublika', 45),
  ('Gana', 'Ganos Respublika', 47),
  ('Graikija', 'Graikijos Respublika', 55),
  ('Gvatemala', 'Gvatemalos Respublika', 33),
  ('Indija', 'Indijos Respublika', 33),
  ('Indonezija', 'Indonezijos Respublika', 33),
  ('Irakas', 'Irako Respublika', 40),
  ('Iranas', 'Irano Islamo Respublika', 37),
  ('Islandija', 'Islandijos Respublika', 70),
  ('Ispanija', 'Ispanijos Karalystė', 58),
  ('Italija', 'Italijos Respublika', 63),
  ('Izraelis', 'Izraelio Valstybė', 70),
  ('Honkongas', 'Ypatingasis Administracinis Kinijos Regionas Honkongas', 40),
  ('Makao', 'Ypatingasis Administracinis Kinijos Regionas Makao', 37),
  ('Japonija', 'Japonija', 87),
  ('Jemenas', 'Jemeno Respublika', 40),
  ('Jordanija', 'Jordanijos Hašimitų Karalystė', 40),
  ('Jungtinė Karalystė', 'Jungtinė Didžiosios Britanijos ir Šiaurės Airijos Karalystė', 67),
  ('JAV (išskyrus Niujorką)', 'Jungtinės Amerikos Valstijos (išskyrus Niujorką)', 61),
  ('JAV – Niujorkas', 'Niujorkas', 82),
  ('Jungtiniai Arabų Emyratai', 'Jungtiniai Arabų Emyratai', 60),
  ('Juodkalnija', 'Juodkalnija', 53),
  ('Kambodža', 'Kambodžos Karalystė', 33),
  ('Kanada', 'Kanada', 55),
  ('Kataras', 'Kataro Valstybė', 52),
  ('Kazachstanas', 'Kazachstano Respublika', 60),
  ('Kenija', 'Kenijos Respublika', 40),
  ('Kinija', 'Kinijos Liaudies Respublika', 37),
  ('Kipras', 'Kipro Respublika', 62),
  ('Kirgizija', 'Kirgizijos Respublika', 60),
  ('Kolumbija', 'Kolumbijos Respublika', 33),
  ('Kongo DR', 'Kongo Demokratinė Respublika', 70),
  ('Pietų Korėja', 'Korėjos Respublika', 67),
  ('Šiaurės Korėja', 'Korėjos Liaudies Demokratinė Respublika', 33),
  ('Kosovas', 'Kosovo Respublika', 40),
  ('Kosta Rika', 'Kosta Rikos Respublika', 33),
  ('Kroatija', 'Kroatijos Respublika', 45),
  ('Kuba', 'Kubos Respublika', 50),
  ('Kuveitas', 'Kuveito Valstybė', 60),
  ('Laosas', 'Laoso Liaudies Demokratinė Respublika', 33),
  ('Latvija', 'Latvijos Respublika', 44),
  ('Lenkija', 'Lenkijos Respublika', 48),
  ('Lesotas', 'Lesoto Karalystė', 33),
  ('Libanas', 'Libano Respublika', 47),
  ('Liberija', 'Liberijos Respublika', 57),
  ('Libija', 'Libijos Valstybė', 33),
  ('Lichtenšteinas', 'Lichtenšteino Kunigaikštystė', 80),
  ('Lietuva', 'Lietuvos Respublika', 28),
  ('Liuksemburgas', 'Liuksemburgo Didžioji Hercogystė', 61),
  ('Madagaskaras', 'Madagaskaro Respublika', 33),
  ('Malaizija', 'Malaizija', 33),
  ('Malavis', 'Malavio Respublika', 33),
  ('Maldyvai', 'Maldyvų Respublika', 60),
  ('Malis', 'Malio Respublika', 40),
  ('Malta', 'Maltos Respublika', 63),
  ('Marokas', 'Maroko Karalystė', 50),
  ('Mauricijus', 'Mauricijaus Respublika', 40),
  ('Mauritanija', 'Mauritanijos Islamo Respublika', 33),
  ('Meksika', 'Meksikos Jungtinės Valstijos', 47),
  ('Mianmaras', 'Mianmaro Sąjungos Respublika', 33),
  ('Moldova', 'Moldovos Respublika', 53),
  ('Monakas', 'Monako Kunigaikštystė', 49),
  ('Mongolija', 'Mongolija', 50),
  ('Mozambikas', 'Mozambiko Respublika', 40),
  ('Namibija', 'Namibijos Respublika', 33),
  ('Naujoji Zelandija', 'Naujoji Zelandija', 40),
  ('Nepalas', 'Nepalo Federacinė Demokratinė Respublika', 33),
  ('Nigerija', 'Nigerijos Federacinė Respublika', 33),
  ('Nyderlandai', 'Nyderlandų Karalystė', 64),
  ('Norvegija', 'Norvegijos Karalystė', 70),
  ('Omanas', 'Omano Sultonatas', 47),
  ('Pakistanas', 'Pakistano Islamo Respublika', 33),
  ('Panama', 'Panamos Respublika', 33),
  ('Papua Naujoji Gvinėja', 'Papua Naujosios Gvinėjos Nepriklausomoji Valstybė', 37),
  ('Peru', 'Peru Respublika', 50),
  ('Pietų Afrika', 'Pietų Afrikos Respublika', 33),
  ('Pietų Sudanas', 'Pietų Sudano Respublika', 37),
  ('Portugalija', 'Portugalijos Respublika', 56),
  ('Prancūzija', 'Prancūzijos Respublika', 69),
  ('Puerto Rikas', 'Puerto Rikas', 43),
  ('Ruanda', 'Ruandos Respublika', 43),
  ('Rumunija', 'Rumunija', 35),
  ('Rusija', 'Rusijos Federacija', 60),
  ('Sakartvelas', 'Sakartvelas', 53),
  ('San Marinas', 'San Marino Respublika', 63),
  ('Saudo Arabija', 'Saudo Arabijos Karalystė', 60),
  ('Seišeliai', 'Seišelių Respublika', 57),
  ('Senegalas', 'Senegalo Respublika', 43),
  ('Sent Kitsas ir Nevis', 'Sent Kitsas ir Nevis', 57),
  ('Serbija', 'Serbijos Respublika', 53),
  ('Singapūras', 'Singapūro Respublika', 60),
  ('Sirija', 'Sirijos Arabų Respublika', 53),
  ('Slovakija', 'Slovakijos Respublika', 53),
  ('Slovėnija', 'Slovėnijos Respublika', 52),
  ('Sudanas', 'Sudano Respublika', 37),
  ('Suomija', 'Suomijos Respublika', 69),
  ('Šiaurės Makedonija', 'Šiaurės Makedonijos Respublika', 40),
  ('Šri Lanka', 'Šri Lankos Demokratinė Socialistinė Respublika', 33),
  ('Švedija', 'Švedijos Karalystė', 70),
  ('Šveicarija', 'Šveicarijos Konfederacija', 80),
  ('Tadžikistanas', 'Tadžikistano Respublika', 60),
  ('Tailandas', 'Tailando Karalystė', 40),
  ('Taivanas', 'Taivanas', 37),
  ('Tanzanija', 'Tanzanijos Jungtinė Respublika', 33),
  ('Tunisas', 'Tuniso Respublika', 40),
  ('Turkija', 'Turkijos Respublika', 37),
  ('Turkmėnistanas', 'Turkmėnistanas', 53),
  ('Uganda', 'Ugandos Respublika', 37),
  ('Ukraina', 'Ukraina', 53),
  ('Urugvajus', 'Urugvajaus Rytų Respublika', 37),
  ('Uzbekistanas', 'Uzbekistano Respublika', 60),
  ('Vatikanas', 'Vatikano Miesto Valstybė', 63),
  ('Venesuela', 'Venesuelos Bolivaro Respublika', 57),
  ('Vengrija', 'Vengrija', 48),
  ('Vietnamas', 'Vietnamo Socialistinė Respublika', 33),
  ('Vokietija', 'Vokietijos Federacinė Respublika', 62),
  ('Zambija', 'Zambijos Respublika', 33),
  ('Zimbabvė', 'Zimbabvės Respublika', 33);

insert into public.per_diem_rates (country, official_name, amount, is_fallback)
values ('Kita valstybė', 'Kitos valstybės', 33, true);

-- Viena „kita valstybė“ norma
create unique index per_diem_rates_single_fallback
  on public.per_diem_rates (is_fallback) where is_fallback;

-- ---------------------------------------------------------------------------
-- Dienpinigiai komandiruotėje
-- ---------------------------------------------------------------------------

alter table public.trip_requests
  add column per_diem_days integer,
  add column per_diem_rate numeric(6, 2),
  add column per_diem_amount numeric(10, 2);

-- Norma šaliai (arba „Kita valstybė“)
create function public.per_diem_rate_for(p_country text)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select amount from public.per_diem_rates where country = p_country),
    (select amount from public.per_diem_rates where is_fallback)
  )
$$;

revoke execute on function public.per_diem_rate_for(text) from public, anon;
grant execute on function public.per_diem_rate_for(text) to authenticated;

-- Pateikiant ataskaitą — užfiksuojami dienpinigiai
create or replace function public.submit_trip_report(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  req public.trip_requests;
  days integer;
  rate numeric;
begin
  select * into req from public.trip_requests where id = p_id for update;
  if not found or req.employee_id is distinct from public.current_employee_id() then
    raise exception 'FORBIDDEN';
  end if;
  if req.status <> 'approved' or req.report_status not in ('open', 'returned') then
    raise exception 'INVALID_STATE';
  end if;

  days := req.end_date - req.start_date + 1;
  rate := public.per_diem_rate_for(req.country);

  update public.trip_requests
  set report_status = 'submitted',
      report_submitted_at = now(),
      per_diem_days = days,
      per_diem_rate = rate,
      per_diem_amount = days * rate
  where id = p_id;
end;
$$;
