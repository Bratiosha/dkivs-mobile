import { calculatePerDiem, calculateSettlement } from "@/features/trips";
import { toAppError } from "@/lib/errors";
import { supabase } from "@/lib/supabase";
import type {
  ExpenseCategory,
  PerDiemRate,
  ReportStatus,
} from "@/types/domain";
import { daysBetween, todayIso } from "@/utils/date";

import type { ReportPeriod, ReportTrip } from "../types";

// Kuriuos matyti (vadovas — padalinio, buhalteris / admin — įmonės) sprendžia RLS
const TRIP_FIELDS = `
  id, reg_number, start_date, end_date, destination, country, estimated_cost,
  per_diem_days, per_diem_rate, per_diem_amount, advance_amount, report_status,
  department:departments (name),
  employee:employees!trip_requests_employee_id_fkey (first_name, last_name)
`;

interface TripRow {
  id: string;
  reg_number: string;
  start_date: string;
  end_date: string;
  destination: string;
  country: string;
  estimated_cost: number | string | null;
  per_diem_days: number | null;
  per_diem_rate: number | string | null;
  per_diem_amount: number | string | null;
  advance_amount: number | string | null;
  report_status: ReportStatus;
  department: { name: string } | null;
  employee: { first_name: string; last_name: string } | null;
}

interface ExpenseRow {
  trip_id: string;
  amount: number | string;
  category: ExpenseCategory;
}

const toNumber = (v: number | string | null) => (v === null ? null : Number(v));

/** Laikotarpio pradžia YYYY-MM-DD; null — be ribos. */
export function periodStart(period: ReportPeriod): string | null {
  const today = todayIso();
  const [y, m] = today.split("-").map(Number);
  const pad = (n: number) => String(n).padStart(2, "0");
  if (period === "month") return `${y}-${pad(m)}-01`;
  if (period === "quarter")
    return `${y}-${pad(Math.floor((m - 1) / 3) * 3 + 1)}-01`;
  if (period === "year") return `${y}-01-01`;
  return null;
}

/** Užklausa su daug id — dalimis, kad URL nebūtų per ilgas. */
async function expensesFor(tripIds: string[]): Promise<ExpenseRow[]> {
  const out: ExpenseRow[] = [];
  for (let i = 0; i < tripIds.length; i += 150) {
    const { data, error } = await supabase
      .from("trip_expenses")
      .select("trip_id, amount, category")
      .in("trip_id", tripIds.slice(i, i + 150));
    if (error) throw toAppError(error);
    out.push(...(data as ExpenseRow[]));
  }
  return out;
}

export const reportsApi = {
  /**
   * Patvirtintos komandiruotės, prasidėjusios per laikotarpį, su faktinėmis
   * išlaidomis, dienpinigiais ir atsiskaitymu.
   */
  async listTrips(
    period: ReportPeriod,
    rates: PerDiemRate[] | null,
  ): Promise<ReportTrip[]> {
    let query = supabase
      .from("trip_requests")
      .select(TRIP_FIELDS)
      .eq("status", "approved")
      .order("start_date", { ascending: false });
    const start = periodStart(period);
    if (start) query = query.gte("start_date", start);

    const { data, error } = await query;
    if (error) throw toAppError(error);
    const trips = data as unknown as TripRow[];
    const expenses = await expensesFor(trips.map((t) => t.id));

    return trips.map((t) => {
      const own = expenses.filter((e) => e.trip_id === t.id);
      const byCategory: ReportTrip["byCategory"] = {};
      let expensesTotal = 0;
      for (const e of own) {
        const amount = Number(e.amount);
        expensesTotal += amount;
        byCategory[e.category] = (byCategory[e.category] ?? 0) + amount;
      }
      const perDiem = calculatePerDiem(
        {
          country: t.country,
          startDate: t.start_date,
          endDate: t.end_date,
          perDiemDays: t.per_diem_days,
          perDiemRate: toNumber(t.per_diem_rate),
          perDiemAmount: toNumber(t.per_diem_amount),
        },
        rates,
      );
      const settlement = calculateSettlement(
        expensesTotal,
        perDiem?.amount ?? 0,
        toNumber(t.advance_amount),
      );

      return {
        id: t.id,
        regNumber: t.reg_number,
        employeeName: t.employee
          ? `${t.employee.first_name} ${t.employee.last_name}`
          : "",
        department: t.department?.name ?? "—",
        country: t.country,
        destination: t.destination,
        startDate: t.start_date,
        endDate: t.end_date,
        days: daysBetween(t.start_date, t.end_date),
        planned: toNumber(t.estimated_cost),
        expenses: Math.round(expensesTotal * 100) / 100,
        perDiem: perDiem?.amount ?? 0,
        total: settlement.total,
        advance: settlement.advance,
        balance: settlement.balance,
        reportStatus: t.report_status,
        byCategory,
      };
    });
  },
};
