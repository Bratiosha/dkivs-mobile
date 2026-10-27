-- NAUJA ĮMONĖ
--
-- 1. Pakeiskite reikšmes žemiau.
-- 2. Paleiskite Supabase SQL Editor'iuje.
-- 3. Rezultate matysite admino el. paštą ir LAIKINĄ SLAPTAŽODĮ — perduokite
--    jį administratoriui. Prisijungęs jis turės slaptažodį pasikeisti, o
--    tada programėlėje (Profilis → Darbuotojai) kurs vadovus ir darbuotojus.
--
-- Reikia migracijos supabase/migrations/20261030000000_company_admin.sql.

select * from private.create_company(
  p_name             => 'UAB LMM',        -- įmonės pavadinimas
  p_code             => 'LMM',                         -- trumpas kodas, unikalus
  p_departments      => array[                         -- padaliniai
                          'Administracija',
                          'Pardavimų skyrius',
                          'Finansų skyrius'
                        ],
  p_admin_department => 'Administracija',              -- admino padalinys (iš sąrašo)
  p_admin_first_name => 'CEO',
  p_admin_last_name  => 'Admin',
  p_admin_email      => 'nojue.ciesna@gmail.com',
  p_admin_position   => 'Direktorius'
);
