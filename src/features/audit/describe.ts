import { ROLE_LABELS, USER_STATUS_LABELS } from "@/constants/roles";
import {
  expenseCategoryLabel,
  REPORT_STATUS_LABELS,
  formatTransports,
  TRANSPORT_LABELS,
  TRIP_STATUS_LABELS,
} from "@/constants/trips";
import type {
  ExpenseCategory,
  ReportStatus,
  Role,
  TransportType,
  TripStatus,
  UserStatus,
} from "@/types/domain";

import type { AuditEntry, AuditEvent } from "./types";

type Data = Record<string, unknown>;

const money = (v: unknown) =>
  v === null || v === undefined || v === ""
    ? "—"
    : `${Number(v).toFixed(2).replace(".", ",")} €`;
const yesNo = (v: unknown) => (v ? "Taip" : "Ne");
const text = (v: unknown) => {
  if (v === null || v === undefined || v === "") return "—";
  const s = String(v);
  return s.length > 60 ? `${s.slice(0, 57)}…` : s;
};

/** Prašymo turinio laukai — jų pakeitimas reiškia naują versiją (F-17). */
const TRIP_FIELDS: Record<
  string,
  [label: string, format: (v: unknown) => string]
> = {
  destination: ["Miestas", text],
  country: ["Šalis", text],
  purpose: ["Tikslas", text],
  description: ["Aprašymas", text],
  host_organization: ["Priimanti organizacija", text],
  expected_results: ["Laukiami rezultatai", text],
  start_date: ["Išvykimo data", text],
  end_date: ["Grįžimo data", text],
  // Seni įrašai — transport (vienas), nauji — transports (sąrašas)
  transport: [
    "Transportas",
    (v) => TRANSPORT_LABELS[v as TransportType] ?? text(v),
  ],
  transport_other: ["Kitas transportas", text],
  transports: [
    "Transportas",
    (v) =>
      Array.isArray(v) && v.length
        ? formatTransports(v as TransportType[])
        : text(v),
  ],
  accommodation_needed: ["Reikia apgyvendinimo", yesNo],
  advance_needed: ["Prašo avanso", yesNo],
  substitute: ["Pavaduos", text],
  cost_transport: ["Planuota kelionė", money],
  cost_accommodation: ["Planuotas apgyvendinimas", money],
  cost_other: ["Planuotos kitos išlaidos", money],
  notes: ["Pastabos", text],
};

const EMPLOYEE_FIELDS: Record<string, [string, (v: unknown) => string]> = {
  first_name: ["Vardas", text],
  last_name: ["Pavardė", text],
  email: ["El. paštas", text],
  position: ["Pareigos", text],
  role: ["Rolė", (v) => ROLE_LABELS[v as Role] ?? text(v)],
  status: ["Būsena", (v) => USER_STATUS_LABELS[v as UserStatus] ?? text(v)],
};

function diff(
  fields: Record<string, [string, (v: unknown) => string]>,
  oldData: Data,
  newData: Data,
): string[] {
  return Object.entries(fields)
    .filter(
      ([key]) => JSON.stringify(oldData[key]) !== JSON.stringify(newData[key]),
    )
    .map(
      ([key, [label, format]]) =>
        `${label}: ${format(oldData[key])} → ${format(newData[key])}`,
    );
}

const changed = (o: Data, n: Data, key: string) =>
  JSON.stringify(o[key]) !== JSON.stringify(n[key]);

const STATUS_TITLES: Partial<Record<TripStatus, string>> = {
  approved: "Patvirtino prašymą",
  rejected: "Atmetė prašymą",
  returned: "Grąžino prašymą tikslinti",
  cancelled: "Atšaukė prašymą",
};

const REPORT_TITLES: Partial<Record<ReportStatus, string>> = {
  submitted: "Pateikė išlaidų ataskaitą",
  returned: "Grąžino ataskaitą taisyti",
  verified: "Patikrino ataskaitą",
  paid: "Pažymėjo apmokėta",
};

function describeTrip(e: AuditEntry): Omit<AuditEvent, "entry" | "version"> {
  const n = (e.newData ?? {}) as Data;
  const o = (e.oldData ?? {}) as Data;
  if (e.action === "insert")
    return { title: "Pateikė komandiruotės prašymą", changes: [] };
  if (e.action === "delete") return { title: "Ištrynė prašymą", changes: [] };

  const content = diff(TRIP_FIELDS, o, n);
  const changes = [...content];
  let title = "Pakeitė prašymą";

  if (changed(o, n, "status")) {
    const status = n.status as TripStatus;
    title =
      status === "pending"
        ? "Pataisė ir pateikė iš naujo"
        : (STATUS_TITLES[status] ?? `Būsena: ${TRIP_STATUS_LABELS[status]}`);
    if (n.decision_comment && status !== "pending")
      changes.push(`Komentaras: „${text(n.decision_comment)}“`);
  } else if (changed(o, n, "report_status")) {
    const report = n.report_status as ReportStatus;
    title =
      REPORT_TITLES[report] ?? `Ataskaita: ${REPORT_STATUS_LABELS[report]}`;
    if (
      n.report_comment &&
      report !== "paid" &&
      changed(o, n, "report_comment")
    )
      changes.push(`Komentaras: „${text(n.report_comment)}“`);
    if (report === "submitted" && n.per_diem_amount !== null)
      changes.push(`Dienpinigiai užfiksuoti: ${money(n.per_diem_amount)}`);
  } else if (changed(o, n, "archived_at")) {
    title = n.archived_at
      ? e.actorName
        ? "Archyvavo"
        : "Archyvuota automatiškai"
      : "Grąžino iš archyvo";
  } else if (changed(o, n, "first_approved_by") && n.first_approved_by) {
    title = "Patvirtino (1-as žingsnis)";
    changes.push("Laukia antro patvirtinimo");
  } else if (changed(o, n, "advance_amount")) {
    title = n.advance_amount ? "Įrašė avansą" : "Pašalino avanso įrašą";
    changes.push(
      `Avansas: ${money(o.advance_amount)} → ${money(n.advance_amount)}`,
    );
  } else if (content.length > 0) {
    title = "Redagavo prašymą";
  }
  return { title, changes };
}

function describeExpense(e: AuditEntry): Omit<AuditEvent, "entry" | "version"> {
  const d = (e.newData ?? e.oldData ?? {}) as Data;
  const label = `${money(d.amount)} — ${expenseCategoryLabel({ category: d.category as ExpenseCategory, categoryOther: (d.category_other as string) ?? "" }) ?? ""}`;
  const details = [
    label,
    d.description ? `„${text(d.description)}“` : "",
  ].filter(Boolean);
  if (e.action === "insert")
    return {
      title: d.receipt_path ? "Pridėjo išlaidą su kvitu" : "Pridėjo išlaidą",
      changes: details,
    };
  if (e.action === "delete")
    return { title: "Ištrynė išlaidą", changes: details };
  return { title: "Pakeitė išlaidą", changes: details };
}

function describeAttachment(
  e: AuditEntry,
): Omit<AuditEvent, "entry" | "version"> {
  const d = (e.newData ?? e.oldData ?? {}) as Data;
  return {
    title: e.action === "delete" ? "Ištrynė priedą" : "Pridėjo priedą",
    changes: [text(d.file_name)],
  };
}

function describeDepartment(
  e: AuditEntry,
): Omit<AuditEvent, "entry" | "version"> {
  const n = (e.newData ?? {}) as Data;
  const o = (e.oldData ?? {}) as Data;
  if (e.action === "insert")
    return { title: `Sukurtas padalinys ${text(n.name)}`, changes: [] };
  if (e.action === "delete")
    return { title: `Pašalintas padalinys ${text(o.name)}`, changes: [] };
  return {
    title: "Pervadintas padalinys",
    changes: [`${text(o.name)} → ${text(n.name)}`],
  };
}

function describeEmployee(
  e: AuditEntry,
): Omit<AuditEvent, "entry" | "version"> {
  const n = (e.newData ?? {}) as Data;
  const o = (e.oldData ?? {}) as Data;
  const name = `${text((n.first_name ?? o.first_name) as string)} ${text((n.last_name ?? o.last_name) as string)}`;
  if (e.action === "insert")
    return { title: `Sukurtas darbuotojas ${name}`, changes: [] };
  if (e.action === "delete")
    return { title: `Ištrintas darbuotojas ${name}`, changes: [] };

  const changes = diff(EMPLOYEE_FIELDS, o, n);
  if (changed(o, n, "department_id")) changes.push("Pakeistas padalinys");
  if (changed(o, n, "must_change_password"))
    return {
      title: n.must_change_password
        ? `Sugeneruotas laikinas slaptažodis: ${name}`
        : `Pasikeitė slaptažodį: ${name}`,
      changes,
    };
  if (changed(o, n, "auth_user_id") && n.auth_user_id)
    return { title: `Aktyvuota paskyra: ${name}`, changes };
  return { title: `Pakeisti darbuotojo duomenys: ${name}`, changes };
}

/**
 * Žurnalo įrašai → suprantami įvykiai. Prašymo versijos (F-17) skaičiuojamos
 * iš eilės: 1 — pateikimas, +1 kiekvienam turinio pakeitimui.
 * `entries` turi būti chronologine tvarka.
 */
export function describeEntries(entries: AuditEntry[]): AuditEvent[] {
  const versions = new Map<string, number>();
  return entries.map((entry) => {
    const described =
      entry.entityType === "trip_request"
        ? describeTrip(entry)
        : entry.entityType === "trip_expense"
          ? describeExpense(entry)
          : entry.entityType === "trip_attachment"
            ? describeAttachment(entry)
            : entry.entityType === "department"
              ? describeDepartment(entry)
              : describeEmployee(entry);

    let version: number | null = null;
    if (entry.entityType === "trip_request") {
      const contentChanged =
        entry.action === "insert" ||
        (entry.action === "update" &&
          diff(TRIP_FIELDS, entry.oldData ?? {}, entry.newData ?? {}).length >
            0);
      if (contentChanged) {
        version = (versions.get(entry.entityId) ?? 0) + 1;
        versions.set(entry.entityId, version);
      }
    }
    return { entry, ...described, version };
  });
}
