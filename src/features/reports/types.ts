import type { ExpenseCategory, ReportStatus } from "@/types/domain";

/** Ataskaitų laikotarpis. */
export type ReportPeriod = "month" | "quarter" | "year" | "all";

/** Viena patvirtinta komandiruotė su apskaičiuotomis sumomis. */
export interface ReportTrip {
  id: string;
  regNumber: string;
  employeeName: string;
  department: string;
  country: string;
  destination: string;
  /** YYYY-MM-DD */
  startDate: string;
  endDate: string;
  days: number;
  /** Planuotos išlaidos (be dienpinigių); null — nenurodyta */
  planned: number | null;
  /** Faktinės išlaidos pagal kvitus */
  expenses: number;
  perDiem: number;
  /** expenses + perDiem */
  total: number;
  advance: number;
  /** > 0 mokėtina darbuotojui, < 0 grąžintina */
  balance: number;
  reportStatus: ReportStatus;
  byCategory: Partial<Record<ExpenseCategory, number>>;
}

/** Eilutė juostinėje diagramoje. */
export interface BarDatum {
  label: string;
  value: number;
  /** Planas — rodomas kaip žymė ant juostos */
  target?: number;
}
