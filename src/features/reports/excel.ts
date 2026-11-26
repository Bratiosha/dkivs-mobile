import { REPORT_STATUS_LABELS } from "@/constants/trips";
import { buildXlsx, type XlsxSheet } from "@/lib/xlsx";

import {
  byCategory,
  byCountry,
  byDepartment,
  byMonth,
  planVsActual,
  summarize,
} from "./aggregate";
import type { BarDatum, ReportTrip } from "./types";

const PERIOD_LABELS = {
  month: "Šis mėnuo",
  quarter: "Šis ketvirtis",
  year: "Šie metai",
  all: "Visos komandiruotės",
} as const;

/** Dviejų stulpelių lapas „pavadinimas — suma“ su „Iš viso“ eilute. */
function groupSheet(name: string, label: string, data: BarDatum[]): XlsxSheet {
  const total = Math.round(data.reduce((a, d) => a + d.value, 0) * 100) / 100;
  return {
    name,
    columns: [
      { header: label, width: 32 },
      { header: "Suma, €", width: 16, format: "money" },
    ],
    rows: [...data.map((d) => [d.label, d.value]), ["Iš viso", total]],
    totalRow: true,
  };
}

/**
 * Ataskaita Excel darbaknyge: komandiruočių sąrašas, suvestinė, planas ir
 * faktas bei grupavimai — kiekvienas atskirame lape.
 */
export function buildReportXlsx(
  trips: ReportTrip[],
  period: keyof typeof PERIOD_LABELS,
  scope: string,
): Uint8Array {
  const s = summarize(trips);

  const tripsSheet: XlsxSheet = {
    name: "Komandiruotės",
    columns: [
      { header: "Reg. Nr.", width: 17 },
      { header: "Darbuotojas", width: 24 },
      { header: "Padalinys", width: 20 },
      { header: "Šalis", width: 16 },
      { header: "Miestas", width: 16 },
      { header: "Išvyko", width: 12 },
      { header: "Grįžo", width: 12 },
      { header: "Dienos", width: 9, format: "int" },
      { header: "Planuota", width: 13, format: "money" },
      { header: "Išlaidos pagal dokumentus", width: 15, format: "money" },
      { header: "Dienpinigiai", width: 13, format: "money" },
      { header: "Iš viso atlyginti", width: 15, format: "money" },
      { header: "Avansas", width: 12, format: "money" },
      { header: "Mokėtina (+) / grąžintina (−)", width: 16, format: "money" },
      { header: "Ataskaitos būsena", width: 20 },
    ],
    rows: [
      ...trips.map((t) => [
        t.regNumber,
        t.employeeName,
        t.department,
        t.country,
        t.destination,
        t.startDate,
        t.endDate,
        t.days,
        t.planned,
        t.expenses,
        t.perDiem,
        t.total,
        t.advance,
        t.balance,
        REPORT_STATUS_LABELS[t.reportStatus],
      ]),
      [
        "Iš viso",
        null,
        null,
        null,
        null,
        null,
        null,
        s.days,
        s.planned,
        s.expenses,
        s.perDiem,
        s.total,
        Math.round(trips.reduce((a, t) => a + t.advance, 0) * 100) / 100,
        null,
        null,
      ],
    ],
    totalRow: true,
  };

  const summarySheet: XlsxSheet = {
    name: "Suvestinė",
    columns: [
      { header: "Rodiklis", width: 40 },
      { header: "Reikšmė", width: 18, format: "money" },
    ],
    rows: [
      ["Laikotarpis", PERIOD_LABELS[period]],
      ["Apimtis", scope],
      ["Komandiruočių", { value: s.trips, format: "int" }],
      ["Komandiruočių dienų", { value: s.days, format: "int" }],
      ["Išlaidos pagal dokumentus, €", s.expenses],
      ["Dienpinigiai, €", s.perDiem],
      ["Iš viso atlyginti, €", s.total],
      ["Planuota (komandiruotės su planu), €", s.planned],
      ["Faktas (tų pačių komandiruočių išlaidos), €", s.actualWithPlan],
      ["Dar mokėtina darbuotojams, €", s.toPay],
    ],
  };

  const plan = planVsActual(trips);
  const planSheet: XlsxSheet = {
    name: "Planas ir faktas",
    columns: [
      { header: "Padalinys", width: 28 },
      { header: "Planuota", width: 14, format: "money" },
      { header: "Faktinės išlaidos", width: 16, format: "money" },
      { header: "Skirtumas", width: 12, format: "percent" },
    ],
    rows: plan.map((p) => [
      p.label,
      p.target ?? null,
      p.value,
      p.target ? (p.value - p.target) / p.target : null,
    ]),
  };

  return buildXlsx([
    summarySheet,
    tripsSheet,
    planSheet,
    groupSheet("Pagal padalinį", "Padalinys", byDepartment(trips)),
    groupSheet("Pagal šalį", "Šalis", byCountry(trips, 50)),
    groupSheet("Pagal mėnesį", "Mėnuo", byMonth(trips)),
    groupSheet("Pagal išlaidų rūšį", "Išlaidų rūšis", byCategory(trips)),
  ]);
}
