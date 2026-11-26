/**
 * Galutinis atsiskaitymas su darbuotoju:
 * iš viso atlyginti (išlaidos + dienpinigiai) − išmokėtas avansas.
 */
export interface Settlement {
  /** Išlaidos pagal dokumentus + dienpinigiai */
  total: number;
  advance: number;
  /** > 0 — mokėtina darbuotojui; < 0 — darbuotojas grąžina; 0 — atsiskaityta */
  balance: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function calculateSettlement(
  expensesTotal: number,
  perDiemAmount: number,
  advance: number | null,
): Settlement {
  const total = round2(expensesTotal + perDiemAmount);
  const paid = advance ?? 0;
  return { total, advance: paid, balance: round2(total - paid) };
}

/** „Mokėtina darbuotojui“ / „Darbuotojas grąžina“ / „Atsiskaityta“ */
export function balanceLabel(balance: number) {
  if (balance > 0) return "Mokėtina darbuotojui";
  if (balance < 0) return "Darbuotojas grąžina";
  return "Atsiskaityta";
}
