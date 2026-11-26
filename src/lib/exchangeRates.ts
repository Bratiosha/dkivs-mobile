/**
 * ECB euro orientaciniai kursai (nemokamas Frankfurter API, be rakto).
 * Lietuvos bankas šioms valiutoms skelbia tuos pačius ECB kursus.
 * Savaitgaliui / šventei grąžinamas paskutinės darbo dienos kursas.
 */
const cache = new Map<string, { rate: number; date: string }>();

export interface EcbRate {
  /** 1 EUR = rate valiutos */
  rate: number;
  /** Kurso data (gali būti ankstesnė už prašytą) */
  date: string;
}

export async function fetchEcbRate(
  currency: string,
  date: string,
): Promise<EcbRate> {
  if (currency === "EUR") return { rate: 1, date };
  const key = `${currency}:${date}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const res = await fetch(
    `https://api.frankfurter.dev/v1/${date}?base=EUR&symbols=${encodeURIComponent(currency)}`,
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = (await res.json()) as {
    date: string;
    rates: Record<string, number>;
  };
  const rate = body.rates?.[currency];
  if (!rate) throw new Error("Kursas nerastas");
  const result = { rate, date: body.date };
  cache.set(key, result);
  return result;
}

/** Originali suma → eurais (2 skaitmenys po kablelio). */
export const toEur = (amount: number, rate: number) =>
  Math.round((amount / rate) * 100) / 100;
