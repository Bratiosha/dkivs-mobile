import type { BudgetUsage } from "./api/budgetsApi";

/** Panaudota biudžeto dalis procentais (gali būti > 100). */
export const usagePercent = (used: number, budget: number) =>
  budget > 0 ? Math.round((used / budget) * 100) : 0;

/**
 * Kiek bus panaudota patvirtinus šią komandiruotę. Jei ji jau patvirtinta —
 * jau įskaičiuota į approved.
 */
export function afterApproval(
  usage: BudgetUsage,
  tripCost: number,
  alreadyApproved: boolean,
) {
  return usage.approved + (alreadyApproved ? 0 : tripCost);
}

/** Įspėjimo lygis: virš 100 % — viršyta, nuo 80 % — artėja. */
export function budgetLevel(percent: number): "ok" | "near" | "over" {
  if (percent > 100) return "over";
  if (percent >= 80) return "near";
  return "ok";
}
