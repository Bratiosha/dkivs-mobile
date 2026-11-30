import { formatTransports } from "@/constants/trips";
import type { Organization, TripRequest } from "@/types/domain";
import { daysBetween, formatDateRange, todayIso } from "@/utils/date";
import { getFullName } from "@/utils/user";

import { formatMoney } from "@/features/trips/format";
import type { PerDiem } from "@/features/trips/perDiem";

export interface DocumentContext {
  trip: TripRequest;
  organization: Organization;
  perDiem: PerDiem | null;
  reportDeadlineDays: number;
}

const or = (value: string, fallback = "—") => value.trim() || fallback;

/** Žymos, kurias galima naudoti šablonuose (F-20). */
export const PLACEHOLDERS: {
  key: string;
  label: string;
  value: (c: DocumentContext) => string;
}[] = [
  { key: "imone", label: "Įmonė", value: (c) => c.organization.name },
  { key: "nr", label: "Registracijos Nr.", value: (c) => c.trip.regNumber },
  { key: "data", label: "Dokumento data", value: () => todayIso() },
  {
    key: "darbuotojas",
    label: "Darbuotojas",
    value: (c) => getFullName(c.trip.employee),
  },
  {
    key: "pareigos",
    label: "Pareigos",
    value: (c) => or(c.trip.employee.position, ""),
  },
  { key: "padalinys", label: "Padalinys", value: (c) => c.trip.departmentName },
  { key: "miestas", label: "Miestas", value: (c) => c.trip.destination },
  { key: "salis", label: "Šalis", value: (c) => c.trip.country },
  { key: "pradzia", label: "Išvykimo data", value: (c) => c.trip.startDate },
  { key: "pabaiga", label: "Grįžimo data", value: (c) => c.trip.endDate },
  {
    key: "laikotarpis",
    label: "Laikotarpis",
    value: (c) => formatDateRange(c.trip.startDate, c.trip.endDate),
  },
  {
    key: "dienos",
    label: "Dienų skaičius",
    value: (c) => String(daysBetween(c.trip.startDate, c.trip.endDate)),
  },
  { key: "tikslas", label: "Tikslas", value: (c) => c.trip.purpose },
  {
    key: "organizacija",
    label: "Priimanti organizacija",
    value: (c) => or(c.trip.hostOrganization),
  },
  {
    key: "transportas",
    label: "Transportas",
    value: (c) => formatTransports(c.trip.transports, c.trip.transportOther),
  },
  {
    key: "apgyvendinimas",
    label: "Apgyvendinimas",
    value: (c) =>
      c.trip.accommodationNeeded ? "reikalingas" : "nereikalingas",
  },
  {
    key: "dienpinigiu_norma",
    label: "Dienpinigių norma",
    value: (c) => (c.perDiem ? formatMoney(c.perDiem.rate) : "—"),
  },
  {
    key: "dienpinigiai",
    label: "Dienpinigiai iš viso",
    value: (c) => (c.perDiem ? formatMoney(c.perDiem.amount) : "—"),
  },
  {
    key: "planuojamos_islaidos",
    label: "Planuojamos išlaidos",
    value: (c) =>
      c.trip.estimatedCost !== null
        ? formatMoney(c.trip.estimatedCost)
        : "nenurodytos",
  },
  {
    key: "avansas",
    label: "Avansas",
    value: (c) =>
      c.trip.advanceAmount !== null
        ? `išmokėti ${formatMoney(c.trip.advanceAmount)}`
        : c.trip.advanceNeeded
          ? "prašomas (suma nustatoma buhalterijoje)"
          : "nemokamas",
  },
  { key: "pavaduoja", label: "Pavaduoja", value: (c) => or(c.trip.substitute) },
  {
    key: "tvirtino",
    label: "Tvirtino",
    value: (c) => (c.trip.decidedBy ? getFullName(c.trip.decidedBy) : "—"),
  },
  {
    key: "ataskaitos_terminas",
    label: "Ataskaitos terminas, d.",
    value: (c) => String(c.reportDeadlineDays),
  },
  {
    key: "parasai",
    label: "Parašų vietos",
    // Specialiai apdorojama render.ts
    value: () => "",
  },
];
