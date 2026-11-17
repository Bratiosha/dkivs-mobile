import type { PerDiemRate, TripRequest } from "@/types/domain";
import { daysBetween } from "@/utils/date";

export interface PerDiem {
  days: number;
  /** Eurais per dieną */
  rate: number;
  amount: number;
  /** Šalies nėra normų sąraše — taikyta „Kita valstybė“ */
  usedFallback: boolean;
  /** Užfiksuota pateikiant ataskaitą (ne skaičiuota pagal dabartines normas) */
  locked: boolean;
}

/** Šalies norma arba „Kita valstybė“. */
export function rateFor(country: string, rates: PerDiemRate[]) {
  const exact = rates.find((r) => r.country === country);
  if (exact) return { rate: exact.amount, usedFallback: false };
  const fallback = rates.find((r) => r.isFallback);
  return fallback ? { rate: fallback.amount, usedFallback: true } : null;
}

/**
 * Dienpinigiai: komandiruotės dienos (įskaitant išvykimo ir grįžimo dieną)
 * × maksimali šalies norma. Pateiktai ataskaitai — užfiksuota reikšmė.
 */
export function calculatePerDiem(
  trip: Pick<
    TripRequest,
    | "country"
    | "startDate"
    | "endDate"
    | "perDiemDays"
    | "perDiemRate"
    | "perDiemAmount"
  >,
  rates: PerDiemRate[] | null,
): PerDiem | null {
  if (
    trip.perDiemAmount !== null &&
    trip.perDiemDays !== null &&
    trip.perDiemRate !== null
  ) {
    return {
      days: trip.perDiemDays,
      rate: trip.perDiemRate,
      amount: trip.perDiemAmount,
      usedFallback: false,
      locked: true,
    };
  }
  if (!rates || !trip.startDate || !trip.endDate) return null;
  const found = rateFor(trip.country, rates);
  if (!found) return null;
  const days = daysBetween(trip.startDate, trip.endDate);
  return {
    days,
    rate: found.rate,
    amount: days * found.rate,
    usedFallback: found.usedFallback,
    locked: false,
  };
}
