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
   7. `supabase/seed.sql` (tik testiniams duomenims)
3. **Authentication → Sign In / Providers**: išjunkite **Allow new users to sign up** (paskyras kuria tik vadovai per Edge Function).
4. Įkelkite Edge Functions (`create-employee` ir `reset-employee-password`):
   ```bash
   npx supabase login
   npx supabase functions deploy create-employee --no-verify-jwt --project-ref <projekto-ref>
   npx supabase functions deploy reset-employee-password --no-verify-jwt --project-ref <projekto-ref>
   ```
   `<projekto-ref>` — dalis iš `EXPO_PUBLIC_SUPABASE_URL` prieš `.supabase.co`. JWT tikrina pati funkcija.
   Arba per Dashboard → Edge Functions → Deploy a new function → Via Editor (išjunkite JWT tikrinimą).
5. Perkraukite `npx expo start --clear` (env kintamieji nuskaitomi paleidžiant).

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

## Testinės paskyros (supabase/seed.sql)

Laikinas slaptažodis visiems: `Laikinas123`. Prisijungus pirmą kartą programėlė paprašys jį pakeisti.

| El. paštas         | Rolė         | Įmonė                  |
| ------------------ | ------------ | ---------------------- |
| jonas@baltlog.lt   | Darbuotojas  | UAB Baltijos logistika |
| ruta@baltlog.lt    | Vadovė       | UAB Baltijos logistika |
| egle@baltlog.lt    | Finansai     | UAB Baltijos logistika |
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
