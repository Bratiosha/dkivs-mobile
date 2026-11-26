import type { TripRequest } from "@/types/domain";
import { todayIso } from "@/utils/date";

/** YYYY-MM-DD + n dienų (UTC, be laiko juostų poslinkio). */
export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

const diffDays = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

export interface ReportDeadline {
  /** YYYY-MM-DD */
  date: string;
  /** Liko dienų (neigiama — praleista) */
  daysLeft: number;
  level: "ok" | "soon" | "overdue";
}

/**
 * Išlaidų ataskaitos terminas (F-21): grįžimo data + N kalendorinių dienų.
 * null — terminas negalioja (nepatvirtinta, jau pateikta ar dar nepasibaigė).
 */
export function reportDeadline(
  trip: Pick<TripRequest, "status" | "reportStatus" | "endDate">,
  deadlineDays: number,
  today = todayIso(),
): ReportDeadline | null {
  if (trip.status !== "approved") return null;
  if (trip.reportStatus !== "open" && trip.reportStatus !== "returned")
    return null;
  const date = addDays(trip.endDate, deadlineDays);
  const daysLeft = diffDays(today, date);
  return {
    date,
    daysLeft,
    level: daysLeft < 0 ? "overdue" : daysLeft <= 2 ? "soon" : "ok",
  };
}
