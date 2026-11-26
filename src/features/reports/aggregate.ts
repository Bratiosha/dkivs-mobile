import { EXPENSE_CATEGORY_LABELS } from "@/constants/trips";
import type { ExpenseCategory } from "@/types/domain";

import type { BarDatum, ReportTrip } from "./types";

const round2 = (n: number) => Math.round(n * 100) / 100;
const sum = (values: number[]) => round2(values.reduce((a, b) => a + b, 0));

const MONTHS = [
  "SAU",
  "VAS",
  "KOV",
  "BAL",
  "GEG",
  "BIR",
  "LIE",
  "RGP",
  "RGS",
  "SPA",
  "LAP",
  "GRU",
];

export interface ReportSummary {
  trips: number;
  days: number;
  expenses: number;
  perDiem: number;
  total: number;
  /** Planas ir faktas tik tų komandiruočių, kurioms planas nurodytas */
  planned: number;
  actualWithPlan: number;
  /** Dar neapmokėtų ataskaitų likutis darbuotojams */
  toPay: number;
}

export function summarize(trips: ReportTrip[]): ReportSummary {
  const withPlan = trips.filter((t) => t.planned !== null);
  return {
    trips: trips.length,
    days: trips.reduce((a, t) => a + t.days, 0),
    expenses: sum(trips.map((t) => t.expenses)),
    perDiem: sum(trips.map((t) => t.perDiem)),
    total: sum(trips.map((t) => t.total)),
    planned: sum(withPlan.map((t) => t.planned ?? 0)),
    actualWithPlan: sum(withPlan.map((t) => t.expenses)),
    toPay: sum(
      trips
        .filter((t) => t.reportStatus !== "paid" && t.balance > 0)
        .map((t) => t.balance),
    ),
  };
}

/** Grupė → suma, didžiausi viršuje. */
function groupBy(
  trips: ReportTrip[],
  key: (t: ReportTrip) => string,
  value: (t: ReportTrip) => number,
): BarDatum[] {
  const map = new Map<string, number>();
  for (const t of trips) map.set(key(t), (map.get(key(t)) ?? 0) + value(t));
  return [...map.entries()]
    .map(([label, v]) => ({ label, value: round2(v) }))
    .sort((a, b) => b.value - a.value);
}

/** Iš viso (išlaidos + dienpinigiai) pagal padalinį. */
export const byDepartment = (trips: ReportTrip[]) =>
  groupBy(
    trips,
    (t) => t.department,
    (t) => t.total,
  );

/** Pagal šalį: didžiausios atskirai, likusios — „Kitos“. */
export function byCountry(trips: ReportTrip[], top = 6): BarDatum[] {
  const all = groupBy(
    trips,
    (t) => t.country,
    (t) => t.total,
  );
  if (all.length <= top + 1) return all;
  const rest = all.slice(top);
  return [
    ...all.slice(0, top),
    { label: `Kitos (${rest.length})`, value: sum(rest.map((r) => r.value)) },
  ];
}

/** Pagal mėnesį, chronologiškai (pagal išvykimo datą). */
export function byMonth(trips: ReportTrip[]): BarDatum[] {
  const map = new Map<string, number>();
  for (const t of trips) {
    const key = t.startDate.slice(0, 7);
    map.set(key, (map.get(key) ?? 0) + t.total);
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, v]) => {
      const [y, m] = key.split("-").map(Number);
      return { label: `${y} ${MONTHS[m - 1]}`, value: round2(v) };
    });
}

/** Išlaidų kategorijos ir dienpinigiai. */
export function byCategory(trips: ReportTrip[]): BarDatum[] {
  const totals = new Map<string, number>();
  for (const t of trips) {
    for (const [category, amount] of Object.entries(t.byCategory)) {
      const label = EXPENSE_CATEGORY_LABELS[category as ExpenseCategory];
      totals.set(label, (totals.get(label) ?? 0) + (amount ?? 0));
    }
  }
  const perDiem = sum(trips.map((t) => t.perDiem));
  if (perDiem > 0) totals.set("Dienpinigiai", perDiem);
  return [...totals.entries()]
    .map(([label, value]) => ({ label, value: round2(value) }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value);
}

/**
 * Planas ir faktinės išlaidos pagal padalinį (be dienpinigių — planas jų
 * neapima). Tik komandiruotės, kurioms planas nurodytas.
 */
export function planVsActual(trips: ReportTrip[]): BarDatum[] {
  const map = new Map<string, { value: number; target: number }>();
  for (const t of trips) {
    if (t.planned === null) continue;
    const row = map.get(t.department) ?? { value: 0, target: 0 };
    row.value += t.expenses;
    row.target += t.planned;
    map.set(t.department, row);
  }
  return [...map.entries()]
    .map(([label, r]) => ({
      label,
      value: round2(r.value),
      target: round2(r.target),
    }))
    .sort((a, b) => b.value - a.value);
}
