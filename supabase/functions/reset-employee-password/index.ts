// Sugeneruoja darbuotojui naują laikiną slaptažodį (pvz. pamiršus).
// Prisijungęs darbuotojas turės jį pasikeisti.
//
// Teisės:
//   admin   — bet kuriam savo įmonės darbuotojui, išskyrus save
//   manager — tik savo padalinio darbuotojams (role „employee“)
//
// Admin API (auth.admin.updateUserById) reikalauja secret rakto, todėl tai
// daroma čia, o ne programėlėje.

import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

// Klaidos kodai sutampa su programėlės AppErrorCode
const fail = (error: string, status: number) => json({ error }, status);

const secretKey = (): string => {
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (keys) return JSON.parse(keys).default;
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
};

// Ta pati logika kaip create-employee (funkcijos įkeliamos atskirai per
// Dashboard, todėl bendro failo nenaudojame)
const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER = "abcdefghijkmnpqrstuvwxyz";
const DIGITS = "23456789";

function generateTempPassword(length = 10): string {
  const all = UPPER + LOWER + DIGITS;
  const random = new Uint32Array(length);
  crypto.getRandomValues(random);
  const chars = Array.from(random, (n, i) => {
    const set = i === 0 ? UPPER : i === 1 ? LOWER : i === 2 ? DIGITS : all;
    return set[n % set.length];
  });
  for (let i = chars.length - 1; i > 0; i--) {
    const j = random[i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return fail("UNKNOWN", 405);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, secretKey(), {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const token = req.headers.get("Authorization")?.replace(/^Bearer /, "");
  if (!token) return fail("SESSION_EXPIRED", 401);
  const { data: auth, error: authError } = await admin.auth.getUser(token);
  if (authError || !auth.user) return fail("SESSION_EXPIRED", 401);

  const { data: caller } = await admin
    .from("employees")
    .select("id, organization_id, department_id, role, status")
    .eq("auth_user_id", auth.user.id)
    .maybeSingle();
  if (!caller || caller.status !== "active") return fail("FORBIDDEN", 403);

  const body = await req.json().catch(() => null);
  const employeeId = typeof body?.employeeId === "string" ? body.employeeId : "";
  if (!employeeId) return fail("INVALID_INPUT", 400);

  const { data: target } = await admin
    .from("employees")
    .select("id, auth_user_id, organization_id, department_id, role, email")
    .eq("id", employeeId)
    .maybeSingle();
  if (!target || target.organization_id !== caller.organization_id)
    return fail("NOT_FOUND", 404);
  if (target.id === caller.id) return fail("FORBIDDEN", 403);

  const allowed =
    caller.role === "admin" ||
    (caller.role === "manager" &&
      target.department_id === caller.department_id &&
      target.role === "employee");
  if (!allowed) return fail("FORBIDDEN", 403);
  if (!target.auth_user_id) return fail("NOT_FOUND", 404);

  const tempPassword = generateTempPassword();
  const { error: updateError } = await admin.auth.admin.updateUserById(
    target.auth_user_id,
    { password: tempPassword },
  );
  if (updateError) return fail("UNKNOWN", 500);

  // Slaptažodžio keitimo trigeris ką tik nuėmė žymą — grąžiname ją, nes
  // laikiną slaptažodį darbuotojas privalo pasikeisti
  await admin
    .from("employees")
    .update({ must_change_password: true })
    .eq("id", target.id);

  return json({ employeeId: target.id, email: target.email, tempPassword });
});
