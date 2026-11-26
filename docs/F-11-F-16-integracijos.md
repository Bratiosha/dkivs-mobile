# F-11 ir F-16: integracijų projektas

Šie du reikalavimai **šiame etape neįgyvendinti**. Jiems reikia mokamų paslaugų arba sutarčių su trečiosiomis šalimis, todėl jie aprašomi kaip tolesnio vystymo kryptis. Sistemos architektūra jiems jau paruošta: yra Supabase Edge Functions, veiksmų žurnalas, dokumentų generavimas ir registracijos numeriai.

## F-11. Integracija su apskaitos (ERP) sistemomis

**Tikslas.** Patikrintos ir apmokėtos komandiruotės išlaidos, dienpinigiai ir avansai automatiškai patenka į įmonės buhalterinę programą. Tada jų nereikia suvedinėti ranka.

**Tipinės Lietuvos sistemos:**
- Rivilė (ERP / GAMA);
- Finvalda;
- Agnum;
- B1.lt;
- Directo.

**Siūlomas sprendimas (du lygiai):**

1. **Failų eksportas (be sutarčių).** Esamas Excel (.xlsx) eksportas papildomas įrašų formatu, kurį priima apskaitos programos importas: CSV arba XML.
   - Kiekvienai eilutei: registracijos Nr., darbuotojo kodas, sąskaita (pvz. 6xxx komandiruočių sąnaudos, 2xxx avansai), suma, PVM, data.
   - Buhalterio ekrane: mygtukas „Eksportuoti į apskaitą“ už pasirinktą laikotarpį.
2. **API integracija.** Nauja Edge Function `erp-sync`.
   - Kai ataskaita pažymima *apmokėta* (`report_status = 'paid'`), funkcija per ERP API sukuria avansinės apyskaitos dokumentą.
   - Prisijungimo raktai saugomi Supabase Secrets ir niekada nepatenka į programėlę.
   - Rezultatas (ERP dokumento Nr., klaida) įrašomas į lentelę `erp_sync_log`; nepavykus kartojama per `pg_cron`.
   - Susiejimas: `organizations.erp_provider` ir sąskaitų plano atitikmenų lentelė `erp_account_map` (išlaidos kategorija → sąskaita).

**Kodėl neįgyvendinta.** ERP API dažniausiai mokamos ir prieinamos tik klientams. Jas reikia testuoti su tikra įmonės duomenų baze.

## F-16. Elektroninis parašas

**Tikslas.** Komandiruotės įsakymą (F-19) ir avansinę apyskaitą pasirašyti kvalifikuotu elektroniniu parašu (eIDAS). Tada popierinio pasirašymo nebereikia.

**Lietuvoje naudojami būdai:**
- Smart-ID;
- Mobile-ID;
- asmens tapatybės kortelė (per Dokobit / Signicat, ar kitą patikimumo užtikrinimo paslaugų teikėją).

**Siūlomas sprendimas:**

1. Programėlė jau generuoja dokumentą PDF formatu. Edge Function `sign-start` siunčia PDF parašo paslaugos API ir gauna sesijos kodą. Naudotojas patvirtina telefone (Smart-ID ar Mobile-ID).
2. `sign-status` gauna pasirašytą dokumentą (PAdES PDF arba ASiC-E) ir išsaugo jį komandiruotės prieduose (`trip_attachments`, F-05). Įvykis įrašomas veiksmų žurnale (F-12).
3. Eiliškumas atitinka tvirtinimo maršrutą (F-15): pirmiausia pasirašo darbuotojas („susipažinau“), tada vadovas.
4. Dokumento būsena (`sign_status`: laukia, pasirašė darbuotojas, pasirašytas) rodoma prie komandiruotės.

**Kodėl neįgyvendinta.** Kvalifikuotas parašas teikiamas tik pagal sutartį su patikimumo užtikrinimo paslaugų teikėju, ir kiekvienas pasirašymas mokamas. Kol jo nėra, sistema generuoja PDF su parašų vietomis, o vadovo sprendimas fiksuojamas sistemoje: kas, kada, veiksmų žurnale.
