# DKIVS Mobile

Darbuotojų komandiruočių ir išlaidų valdymo sistemos mobilioji programėlė.
Expo + Expo Router + TypeScript + NativeWind.

## Paleidimas

```bash
npm install
npx expo start
```

Telefone atidarykite **Expo Go** ir nuskenuokite QR kodą.

## Supabase

Backend'as — [Supabase](https://supabase.com) (Postgres + Auth).

1. Sukurkite projektą ir įrašykite raktus. Lengviausia per EAS (sukuria projektą ir `.env.local`):
   ```bash
   npx eas-cli@latest init
   npx eas-cli@latest integrations:supabase:connect
   ```
   Arba rankiniu būdu: sukurkite projektą supabase.com, nukopijuokite `.env.example` į `.env.local` ir įrašykite URL bei publishable raktą.
2. Supabase **SQL Editor** paleiskite eilės tvarka:
   1. `supabase/migrations/20261026000000_init.sql`
   2. `supabase/migrations/20261027000000_temp_passwords.sql`
   3. `supabase/migrations/20261028000000_trip_requests.sql`
   4. `supabase/migrations/20261029000000_trip_details_approval.sql`
   5. `supabase/migrations/20261030000000_company_admin.sql`
   6. `supabase/migrations/20261031000000_trip_expenses.sql`
   7. `supabase/migrations/20261101000000_reports_notifications.sql`
   8. `supabase/migrations/20261102000000_per_diem.sql`
   9. `supabase/migrations/20261103000000_advance.sql`
   10. `supabase/seed.sql` (tik testiniams duomenims)
3. **Authentication → Sign In / Providers**: išjunkite **Allow new users to sign up** (paskyras kuria tik vadovai per Edge Function).
4. Įkelkite Edge Functions (`create-employee`, `reset-employee-password`, `notify`):
   ```bash
   npx supabase login
   npx supabase functions deploy create-employee --no-verify-jwt --project-ref <projekto-ref>
   npx supabase functions deploy reset-employee-password --no-verify-jwt --project-ref <projekto-ref>
   npx supabase functions deploy notify --no-verify-jwt --project-ref <projekto-ref>
   ```
   `<projekto-ref>` — dalis iš `EXPO_PUBLIC_SUPABASE_URL` prieš `.supabase.co`. JWT tikrina pati funkcija.
   Arba per Dashboard → Edge Functions → Deploy a new function → Via Editor (išjunkite JWT tikrinimą).
5. Perkraukite `npx expo start --clear` (env kintamieji nuskaitomi paleidžiant).

## Push pranešimai (Android)

Veikia tik development / production build'e (ne Expo Go). Android'ui reikia Firebase:

1. [Firebase Console](https://console.firebase.google.com) → sukurkite projektą → **Add app → Android**, package `com.banancikas.dkivsmobile`.
2. Atsisiųskite `google-services.json` į projekto šaknį ir `app.json` → `expo.android` pridėkite `"googleServicesFile": "./google-services.json"`.
3. Firebase **Project settings → Service accounts → Generate new private key**. Šio failo NEDĖKITE į projektą.
4. [expo.dev](https://expo.dev) → projektas → **Credentials → Android → FCM V1 service account key → Add** ir įkelkite 3 žingsnio failą.
5. Iš naujo: `npx eas-cli@latest build --profile development --platform android`.

| Įvykis                        | Kas gauna pranešimą                        |
| ----------------------------- | ------------------------------------------ |
| Pateiktas prašymas            | padalinio vadovas (nėra — admin)           |
| Prašymas patvirtintas/atmestas | darbuotojas                               |
| Pateikta išlaidų ataskaita    | buhalteris (nėra — admin)                  |
| Ataskaita patikrinta / grąžinta / apmokėta | darbuotojas                   |

## Išlaidų ataskaita

Patvirtintai komandiruotei: darbuotojas prideda išlaidas su kvitais → **Pateikti ataskaitą** (išlaidos užrakinamos) → buhalteris **Patikrinta** arba **Grąžinti taisyti** (su komentaru) → **Apmokėta**.

## Avansas ir atsiskaitymas

Buhalteris komandiruotėje įrašo išmokėtą avansą. Programėlė apskaičiuoja: išlaidos + dienpinigiai − avansas = **mokėtina darbuotojui** arba **darbuotojas grąžina**. Tas pats atsispindi PDF ir Excel eksporte.

## Ataskaitos

Apžvalga arba Tvirtinimai / Išlaidos → **Ataskaitos** (vadovas — savo padalinio, buhalteris ir admin — visos įmonės): suvestinė, planas ir faktas, išlaidos pagal padalinį, šalį, mėnesį ir rūšį, eksportas į Excel (.xlsx).

## Prašymo grąžinimas tikslinti

Vadovas gali prašymą **Patvirtinti**, **Atmesti** arba **Grąžinti tikslinti** (su komentaru). Darbuotojas mato komentarą, pataiso prašymą ir **pateikia iš naujo** — jis vėl laukia sprendimo.

## Registracijos numeriai

Kiekviena komandiruotė automatiškai gauna unikalų, nekeičiamą numerį `{įmonės kodas}-K-{metai}-{eilės nr.}`, pvz. `BLT-K-2026-0007`. Numeracija atskira kiekvienai įmonei ir metams (skaitiklis `registration_counters`). Numeris rodomas kortelėje, prašyme, avansinėje apyskaitoje ir Excel eksporte.

## Pranešimai programėlėje

Apžvalgoje — varpelis su neperskaitytų skaičiumi → **Pranešimai**. Juos įrašo `notify` funkcija (tiems patiems gavėjams kaip push) į lentelę `notifications`; nauji atsiranda iš karto per Supabase Realtime. Veikia ir be push / Firebase. Paspaudus — atidaroma komandiruotė ir pranešimas pažymimas perskaitytu.

## Paieška ir filtrai

Komandiruočių ir tvirtinimų sąrašuose — paieška pagal registracijos numerį, miestą, šalį, tikslą, organizaciją, padalinį ar darbuotoją (be lietuviškų raidžių: „siauliai“ randa „Šiauliai“). Mygtukas šalia — filtrai pagal laiką (būsimos, vyksta dabar, praėjusios) ir būseną.

## Veiksmų istorija ir versijos

Kiekvieną prašymo, išlaidos ar darbuotojo pakeitimą DB trigeris įrašo į `audit_log`: kas, kada ir visa įrašo būsena prieš bei po. Žurnalo keisti ar trinti negali niekas.

- Komandiruotė → **Istorija**: visi veiksmai, pakeisti laukai (senas → naujas) ir prašymo versijos (v1 — pateikimas, +1 kiekvienam turinio pataisymui).
- Profilis → **Veiksmų žurnalas** (tik admin): visos įmonės pakeitimai su filtru.

## Dienpinigiai

Skaičiuojama automatiškai: komandiruotės dienos (su išvykimo ir grįžimo diena) × maksimali šalies norma pagal LR Vyriausybės nutarimą Nr. 526 (2023-06-28 red. Nr. 504). Šalies nėra sąraše — „Kita valstybė“ (33 €). Pateikus ataskaitą suma užfiksuojama.

Normos — lentelėje `per_diem_rates`. Pasikeitus nutarimui, atnaujinkite SQL Editor'iuje, pvz.:
```sql
update per_diem_rates set amount = 46 where country = 'Latvija';
```

## Avansinė apyskaita (PDF)

Komandiruotė → **Avansinė apyskaita (PDF)**: darbuotojas, komandiruotė, išlaidų lentelė, dienpinigiai, suma atlyginti, parašų vietos ir kiekvienas kvitas atskirame lape. Telefone — dalijimosi langas (išsaugoti, el. paštas), naršyklėje — spausdinimas → „Išsaugoti kaip PDF“.

## Nauja įmonė

1. Atidarykite `supabase/new_company.sql`, įrašykite įmonės pavadinimą, kodą, padalinius ir admino duomenis.
2. Paleiskite Supabase **SQL Editor**. Rezultate — admino el. paštas ir **laikinas slaptažodis**.
3. Admin prisijungia, pasikeičia slaptažodį ir **Profilis → Darbuotojai** kuria vadovus bei darbuotojus.

## Darbuotojų valdymas (Profilis → Darbuotojai)

| Veiksmas                                  | Admin                     | Vadovas                          |
| ----------------------------------------- | ------------------------- | -------------------------------- |
| Matyti sąrašą                             | visa įmonė                | savo padalinys                   |
| Sukurti darbuotoją                        | bet kokia rolė, padalinys | tik „darbuotojas“, savo padalinys |
| Keisti rolę, padalinį, užblokuoti         | taip (ne sau)             | ne                               |
| Naujas laikinas slaptažodis               | taip (ne sau)             | savo padalinio darbuotojams      |

## Padaliniai (Profilis → Padaliniai, tik admin)

Sukurti, pervadinti ir pašalinti padalinius. Matyti darbuotojų skaičius ir vadovai (be vadovo prašymus tvirtina admin). Pašalinti galima tik tuščią padalinį. Pakeitimai registruojami veiksmų žurnale.

## Biudžetai ir limitai

Padalinių ekrane admin nustato kiekvieno padalinio **metinį biudžetą** ir įmonės **vienos komandiruotės limitą**. Viršijimas neblokuoja, bet:
- darbuotojas formoje mato įspėjimą, jei planuotos išlaidos viršija limitą;
- tvirtinantis vadovas prie prašymo mato padalinio biudžeto juostą (patvirtinta + ši komandiruotė) ir įspėjimą, kai bus viršyta ar panaudota > 80 %.

## Terminai ir priminimai

- Išlaidų ataskaitą reikia pateikti per N kalendorinių dienų po grįžimo (numatyta 10; admin keičia Padaliniuose ir nustatymuose). Komandiruotės ekrane rodomas terminas, likusios dienos arba vėlavimas.
- Kasdien 05:00 UTC `pg_cron` užduotis `dkivs-daily-reminders` kviečia `send_due_reminders()`, kuri įrašo pranešimus: darbuotojui — likus 2 d. ir praleidus terminą; tvirtinantiems — kai laukiantis prašymas prasideda per 2 d. Kiekvienas priminimas siunčiamas vieną kartą (`reminder_log`), grąžinus ataskaitą — iš naujo.

## Priedai ir PDF kvitai

- Kvitas gali būti nuotrauka arba **PDF** (el. sąskaita, bilietas). PDF kvitas atidaromas naršyklėje; avansinėje apyskaitoje pažymimas „PDF (pridedamas atskirai)“.
- Komandiruotė → **Priedai**: kvietimas, darbotvarkė, bilietai, sutartys (PDF, nuotraukos, Word, Excel, tekstas, iki 20 MB). Įkelti gali visi, kas mato komandiruotę, ištrinti — tik įkėlęs. Bucket `attachments`, lentelė `trip_attachments`, veiksmai — žurnale.

## Valiutos ir grąžinimas pagal įrašą

- Išlaidą galima įvesti užsienio valiuta: programėlė parenka **ECB kursą** išlaidos dienai (nemokamas Frankfurter API; Lietuvos bankas šioms valiutoms skelbia tuos pačius kursus), jį galima pataisyti ranka. Saugoma originali suma, valiuta ir kursas, o visos sumos skaičiuojamos eurais.
- Buhalteris prie konkrečios išlaidos gali **pažymėti, ką taisyti**. Grąžinant ataskaitą su pažymėtais įrašais bendras komentaras nebūtinas; darbuotojas mato pastabą prie įrašo. Patikrinus žymos nuimamos.

## Tvirtinimo maršrutai

Padaliniuose ir nustatymuose admin nustato **antro patvirtinimo ribą** (€) ir **antrą tvirtintoją** (administratorius arba buhalteris). Maršrutas: padalinio vadovas → jei planuota suma ≥ ribos, antras tvirtintojas → patvirtinta. Antram tvirtintojui siunčiamas pranešimas, buhalteriui atsiranda skirtukas „2 žingsnis“. Grąžinus ar pakeitus prašymo sumas / datas pirmas patvirtinimas panaikinamas. Tuščia riba — vienas žingsnis (kaip anksčiau).

## Įsakymai ir dokumentų šablonai

- Patvirtinta komandiruotė → **Dokumentai**: *Įsakymas dėl komandiravimo* ir *Komandiruotės pažymėjimas*. Pirmiausia atsidaro peržiūra programėlėje, tada — **Atsisiųsti PDF** (sistemos langas „Išsaugoti kaip PDF“ / spausdinti) arba **Persiųsti** (el. paštas, žinutės; tik telefone) su komandiruotės duomenimis, dienpinigiais pagal nutarimą Nr. 526, avansu ir parašų vietomis.
- Profilis → **Dokumentų šablonai** (admin): tekstą galima keisti, žymos (`{{darbuotojas}}`, `{{salis}}`, `{{laikotarpis}}`, `{{dienpinigiai}}`…) įterpiamos paspaudus, yra peržiūra su pavyzdžiu ir „Atkurti numatytąjį“. Lentelė `document_templates`.

## Archyvas ir saugojimo terminai

- Užbaigtos komandiruotės (apmokėtos, atmestos, atšauktos) po **N dienų** (numatyta 90) kasdien automatiškai archyvuojamos (`pg_cron` užduotis `dkivs-daily-archive`). Jos dingsta iš aktyvių sąrašų, bet lieka ataskaitose ir **Archyve** (Komandiruotės → Archyvas, tvirtintojams — ikona šalia Ataskaitų).
- **Saugojimo terminas** (numatyta 10 m. nuo grįžimo) — jam suėjus admin komandiruotės ekrane gali dokumentus **sunaikinti** (išlaidos, kvitai, priedai). Sunaikinimas lieka veiksmų žurnale. Admin gali ir archyvuoti ranka ar grąžinti iš archyvo; terminus keičia Padaliniuose ir nustatymuose.

## Testinės paskyros (supabase/seed.sql)

Laikinas slaptažodis visiems: `Laikinas123`. Prisijungus pirmą kartą programėlė paprašys jį pakeisti.

| El. paštas         | Rolė         | Įmonė                  |
| ------------------ | ------------ | ---------------------- |
| jonas@baltlog.lt   | Darbuotojas  | UAB Baltijos logistika |
| ruta@baltlog.lt    | Vadovė       | UAB Baltijos logistika |
| egle@baltlog.lt    | Buhalteris   | UAB Baltijos logistika |
| admin@baltlog.lt   | Admin        | UAB Baltijos logistika |
| tomas@jurutech.lt  | Darbuotojas  | UAB Jūrų technika      |
| mantas@baltlog.lt  | Darbuotojas  | UAB Baltijos logistika |

## Kaip veikia prisijungimas

1. Vadovas arba admin programėlėje: **Profilis → Darbuotojai → Naujas darbuotojas**. Įveda vardą, el. paštą, pareigas; admin dar pasirenka padalinį ir rolę (vadovas kuria tik darbuotojus savo padalinyje).
2. Edge Function `create-employee` patikrina teises, sukuria Supabase paskyrą ir sugeneruoja **laikiną slaptažodį**, kuris parodomas vadovui vieną kartą.
3. Vadovas perduoda el. paštą ir laikiną slaptažodį darbuotojui.
4. Darbuotojas prisijungia ir iškart mato ekraną **„Pasikeiskite slaptažodį“** — kitur patekti negali, kol nepakeičia.
5. Pakeitus slaptažodį DB trigeris nuima `must_change_password` žymą. Sesiją saugo ir atnaujina Supabase klientas.

## Struktūra

```
src/
├── app/                 # Tik maršrutai (Expo Router)
│   ├── (auth)/          # login — matomas neprisijungus
│   ├── change-password.tsx  # privalomas po prisijungimo su laikinu slaptažodžiu
│   ├── new-employee.tsx     # vadovas / admin kuria darbuotoją
│   ├── (app)/           # home, trips, approvals, profile — tik prisijungus
│   ├── _layout.tsx      # Stack.Protected apsauga pagal sesiją
│   └── index.tsx        # „/“ nukreipimas
├── features/            # Verslo logika pagal sritis
│   ├── auth/            # api, components, hooks, schemas, store, types
│   ├── dashboard/
│   ├── employees/       # darbuotojų kūrimas
│   └── profile/
├── components/          # Bendri komponentai
│   ├── ui/              # Button, TextField, Card, Badge, Avatar, Alert
│   ├── form/            # FormTextField (react-hook-form)
│   └── layout/          # Screen, ScreenTitle, EmptyState
├── lib/                 # errors, supabase klientas
├── constants/           # rolės
├── types/domain.ts      # Organization, Department, User, Invitation, Session
└── utils/
supabase/
├── migrations/          # DB schema, RLS, trigeriai
├── functions/           # Edge Functions (Deno): create-employee
└── seed.sql             # Testiniai duomenys
```

**Taisyklės:**
- Ekranai `app/` aplanke tik sujungia komponentus iš `features/`.
- Kiti moduliai importuoja iš `@/features/<modulis>` (per `index.ts`), ne iš vidinių failų.
- Visa komunikacija su duomenimis eina per `features/*/api/*.ts`. Prijungus backend'ą keičiasi tik šie failai.

## Komandos

```bash
npm run typecheck   # TypeScript patikra
npx prettier --write "src/**/*.{ts,tsx}"
```
