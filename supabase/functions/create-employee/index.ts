// Sukuria darbuotoją su laikinu slaptažodžiu. Kviečia vadovas arba admin.
//
// Teisės:
//   admin   — bet kuriame savo įmonės padalinyje, su bet kokia role
//   manager — tik savo padalinyje ir tik su role „employee“
//
// Admin API (auth.admin.createUser) reikalauja secret rakto, todėl tai
// daroma čia, o ne programėlėje.

import { createClient } from "npm:@supabase/supabase-js@2";

type Role = "employee" | "manager" | "finance" | "admin";
const ROLES: Role[] = ["employee", "manager", "finance", "admin"];

interface CreateEmployeeInput {
  firstName: string;
  lastName: string;
  email: string;
  position: string;
  role: Role;
  departmentId: string;
}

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

// Be lengvai supainiojamų simbolių (0/O, 1/l/I)
const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER = "abcdefghijkmnpqrstuvwxyz";
const DIGITS = "23456789";

function generateTempPassword(length = 10): string {
  const all = UPPER + LOWER + DIGITS;
  const random = new Uint32Array(length);
  crypto.getRandomValues(random);
  const chars = Array.from(random, (n, i) => {
    // Garantuoja bent vieną didžiąją, mažąją raidę ir skaitmenį
    const set = i === 0 ? UPPER : i === 1 ? LOWER : i === 2 ? DIGITS : all;
    return set[n % set.length];
  });
  // Sumaišo, kad garantuoti simboliai nebūtų pradžioje
  for (let i = chars.length - 1; i > 0; i--) {
    const j = random[i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

function parseInput(body: unknown): CreateEmployeeInput | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

  const input = {
    firstName: str(b.firstName),
    lastName: str(b.lastName),
    email: str(b.email).toLowerCase(),
    position: str(b.position),
    role: str(b.role) as Role,
    departmentId: str(b.departmentId),
  };
  if (
    !input.firstName ||
    !input.lastName ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email) ||
    !ROLES.includes(input.role) ||
    !input.departmentId
  )
    return null;
  return input;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return fail("UNKNOWN", 405);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, secretKey(), {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Kas kviečia: tikrinamas naudotojo JWT
  const token = req.headers.get("Authorization")?.replace(/^Bearer /, "");
  if (!token) return fail("SESSION_EXPIRED", 401);
  const { data: auth, error: authError } = await admin.auth.getUser(token);
  if (authError || !auth.user) return fail("SESSION_EXPIRED", 401);

  const { data: caller } = await admin
    .from("employees")
    .select("organization_id, department_id, role, status")
    .eq("auth_user_id", auth.user.id)
    .maybeSingle();
  if (!caller || caller.status !== "active") return fail("FORBIDDEN", 403);
  if (caller.role !== "admin" && caller.role !== "manager")
    return fail("FORBIDDEN", 403);

  const input = parseInput(await req.json().catch(() => null));
  if (!input) return fail("INVALID_INPUT", 400);

  if (
    caller.role === "manager" &&
    (input.departmentId !== caller.department_id || input.role !== "employee")
  )
    return fail("FORBIDDEN", 403);

  // Padalinys turi būti kviečiančiojo įmonėje
  const { data: department } = await admin
    .from("departments")
    .select("id")
    .eq("id", input.departmentId)
    .eq("organization_id", caller.organization_id)
    .maybeSingle();
  if (!department) return fail("FORBIDDEN", 403);

  const { count } = await admin
    .from("employees")
    .select("id", { count: "exact", head: true })
    .eq("email", input.email);
  if (count) return fail("EMAIL_TAKEN", 409);

  const tempPassword = generateTempPassword();
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: input.email,
    password: tempPassword,
    email_confirm: true,
  });
  if (createError || !created.user) {
    const taken = createError?.code === "email_exists" || createError?.status === 422;
    return fail(taken ? "EMAIL_TAKEN" : "UNKNOWN", taken ? 409 : 500);
  }

  const { data: employee, error: insertError } = await admin
    .from("employees")
    .insert({
      auth_user_id: created.user.id,
      organization_id: caller.organization_id,
      department_id: input.departmentId,
      first_name: input.firstName,
      last_name: input.lastName,
      email: input.email,
      position: input.position,
      role: input.role,
      status: "active",
      must_change_password: true,
    })
    .select("id")
    .single();
  if (insertError || !employee) {
    // Neliekame su auth paskyra be darbuotojo įrašo
    await admin.auth.admin.deleteUser(created.user.id);
    return fail("UNKNOWN", 500);
  }

  return json({ employeeId: employee.id, email: input.email, tempPassword });
});
