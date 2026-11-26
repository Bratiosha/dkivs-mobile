// Pranešimai apie komandiruotės įvykius: įrašas programėlėje (notifications)
// ir push (Expo Push API).
//
// Programėlė kviečia po sėkmingo veiksmo: { event, tripId }. Funkcija
// patikrina, kad įvykis tikrai įvyko ir kad jį atliko kvietėjas, tada
// pati nusprendžia, kam siųsti — todėl per ją negalima siųsti netikrų
// pranešimų ar pranešimų pasirinktiems žmonėms.
//
//   trip_submitted   — darbuotojas pateikė prašymą    → padalinio vadovai (nėra — admin)
//   trip_first_approved — 1 žingsnis patvirtintas      → antro žingsnio tvirtintojai
//   trip_decided     — vadovas patvirtino / atmetė     → darbuotojas
//   report_submitted — darbuotojas pateikė ataskaitą   → finansai (nėra — admin)
//   report_reviewed  — finansai patikrino / grąžino / apmokėjo → darbuotojas

import { createClient } from "npm:@supabase/supabase-js@2";

type Event =
  | "trip_submitted"
  | "trip_first_approved"
  | "trip_decided"
  | "report_submitted"
  | "report_reviewed";
const EVENTS: Event[] = [
  "trip_submitted",
  "trip_first_approved",
  "trip_decided",
  "report_submitted",
  "report_reviewed",
];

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

const fail = (error: string, status: number) => json({ error }, status);

const secretKey = (): string => {
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (keys) return JSON.parse(keys).default;
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
};

interface Trip {
  id: string;
  employee_id: string;
  organization_id: string;
  department_id: string;
  destination: string;
  status: "pending" | "returned" | "approved" | "rejected" | "cancelled";
  decided_by: string | null;
  first_approved_by: string | null;
  report_status: "open" | "submitted" | "returned" | "verified" | "paid";
  report_reviewed_by: string | null;
  employee: { first_name: string; last_name: string } | null;
}

interface Message {
  recipients: string[];
  title: string;
  body: string;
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
    .select("id, status")
    .eq("auth_user_id", auth.user.id)
    .maybeSingle();
  if (!caller || caller.status !== "active") return fail("FORBIDDEN", 403);

  const body = await req.json().catch(() => null);
  const event = body?.event as Event;
  const tripId = typeof body?.tripId === "string" ? body.tripId : "";
  if (!EVENTS.includes(event) || !tripId) return fail("INVALID_INPUT", 400);

  const { data: trip } = await admin
    .from("trip_requests")
    .select(
      "id, employee_id, organization_id, department_id, destination, status, decided_by, first_approved_by, report_status, report_reviewed_by, employee:employees!trip_requests_employee_id_fkey (first_name, last_name)",
    )
    .eq("id", tripId)
    .maybeSingle<Trip>();
  if (!trip) return fail("NOT_FOUND", 404);

  const employeeName = trip.employee
    ? `${trip.employee.first_name} ${trip.employee.last_name}`
    : "Darbuotojas";

  /** Aktyvūs įmonės darbuotojai su role; jei tokių nėra — įmonės admin. */
  const roleOrAdmins = async (role: string, departmentId?: string) => {
    let query = admin
      .from("employees")
      .select("id")
      .eq("organization_id", trip.organization_id)
      .eq("status", "active")
      .eq("role", role)
      .neq("id", trip.employee_id);
    if (departmentId) query = query.eq("department_id", departmentId);
    const { data } = await query;
    if (data?.length) return data.map((e) => e.id);
    const { data: admins } = await admin
      .from("employees")
      .select("id")
      .eq("organization_id", trip.organization_id)
      .eq("status", "active")
      .eq("role", "admin")
      .neq("id", trip.employee_id);
    return (admins ?? []).map((e) => e.id);
  };

  // Įvykis turi atitikti dabartinę būseną ir kvietėją
  let message: Message | null = null;
  if (event === "trip_submitted") {
    if (trip.employee_id !== caller.id || trip.status !== "pending")
      return fail("FORBIDDEN", 403);
    message = {
      recipients: await roleOrAdmins("manager", trip.department_id),
      title: "Naujas komandiruotės prašymas",
      body: `${employeeName} prašo komandiruotės: ${trip.destination}`,
    };
  } else if (event === "trip_first_approved") {
    if (trip.first_approved_by !== caller.id || trip.status !== "pending")
      return fail("FORBIDDEN", 403);
    const { data: org } = await admin
      .from("organizations")
      .select("second_approver_role")
      .eq("id", trip.organization_id)
      .single();
    message = {
      recipients: (await roleOrAdmins(org?.second_approver_role ?? "admin")).filter(
        (id) => id !== caller.id,
      ),
      title: "Laukia antro patvirtinimo",
      body: `${employeeName}: ${trip.destination} — vadovas patvirtino, reikia jūsų sprendimo.`,
    };
  } else if (event === "trip_decided") {
    const decided = {
      approved: [
        "Komandiruotė patvirtinta",
        "galite pildyti išlaidas ir kvitus.",
      ],
      returned: [
        "Prašymas grąžintas tikslinti",
        "pataisykite pagal vadovo komentarą ir pateikite iš naujo.",
      ],
      rejected: ["Komandiruotė atmesta", "peržiūrėkite vadovo komentarą."],
    } as const;
    const status = trip.status as keyof typeof decided;
    if (trip.decided_by !== caller.id || !(status in decided))
      return fail("FORBIDDEN", 403);
    message = {
      recipients: [trip.employee_id],
      title: decided[status][0],
      body: `${trip.destination} — ${decided[status][1]}`,
    };
  } else if (event === "report_submitted") {
    if (trip.employee_id !== caller.id || trip.report_status !== "submitted")
      return fail("FORBIDDEN", 403);
    message = {
      recipients: await roleOrAdmins("finance"),
      title: "Nauja išlaidų ataskaita",
      body: `${employeeName}: ${trip.destination}`,
    };
  } else if (event === "report_reviewed") {
    const texts = {
      verified: ["Ataskaita patikrinta", "buhalterija patikrino jūsų išlaidas."],
      returned: ["Ataskaita grąžinta", "buhalterija prašo pataisyti išlaidas."],
      paid: ["Išlaidos apmokėtos", "komandiruotės išlaidos apmokėtos."],
    } as const;
    const status = trip.report_status as keyof typeof texts;
    if (trip.report_reviewed_by !== caller.id || !(status in texts))
      return fail("FORBIDDEN", 403);
    message = {
      recipients: [trip.employee_id],
      title: texts[status][0],
      body: `${trip.destination} — ${texts[status][1]}`,
    };
  }

  if (!message || message.recipients.length === 0) return json({ sent: 0 });

  // Pranešimai programėlėje (F-09) — net jei push neįjungtas
  await admin.from("notifications").insert(
    message.recipients.map((employee_id) => ({
      employee_id,
      trip_id: trip.id,
      title: message!.title,
      body: message!.body,
    })),
  );

  const { data: tokens } = await admin
    .from("push_tokens")
    .select("token")
    .in("employee_id", message.recipients);
  if (!tokens?.length) return json({ sent: 0 });

  const messages = tokens.map(({ token }) => ({
    to: token,
    title: message!.title,
    body: message!.body,
    sound: "default",
    channelId: "default",
    data: { tripId: trip.id },
  }));

  const res = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(messages),
  });
  const result = await res.json().catch(() => null);

  // Ištrinti nebegaliojančius įrenginius (programėlė ištrinta ir pan.)
  const tickets: { status: string; details?: { error?: string } }[] =
    result?.data ?? [];
  const stale = tickets.flatMap((t, i) =>
    t.details?.error === "DeviceNotRegistered" ? [messages[i].to] : [],
  );
  if (stale.length) await admin.from("push_tokens").delete().in("token", stale);

  return json({ sent: messages.length - stale.length });
});
