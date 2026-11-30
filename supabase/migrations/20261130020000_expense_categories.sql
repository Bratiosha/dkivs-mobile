-- Išlaidų kategorijos: daugiau dažnų komandiruotės išlaidų ir „Kita“ su
-- darbuotojo įrašytu pavadinimu (čekiams kategorizuoti).

alter type public.expense_category add value if not exists 'parking' after 'fuel';
alter type public.expense_category add value if not exists 'tolls' after 'parking';
alter type public.expense_category add value if not exists 'event_fee' after 'meals';
alter type public.expense_category add value if not exists 'visa_insurance' after 'event_fee';

alter table public.trip_expenses
  add column category_other text not null default ''
    check (length(category_other) <= 60);

-- Esamoms „Kita“ išlaidoms — trumpas pavadinimas iš aprašymo
alter table public.trip_expenses disable trigger audit_trip_expenses;
update public.trip_expenses
  set category_other = left(coalesce(nullif(trim(description), ''), 'Kita'), 60)
  where category = 'other' and category_other = '';
alter table public.trip_expenses enable trigger audit_trip_expenses;

alter table public.trip_expenses
  add constraint trip_expenses_category_other_required
    check (category <> 'other' or length(trim(category_other)) > 0);
