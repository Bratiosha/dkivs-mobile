import { useCallback, useEffect, useState } from "react";

import { budgetsApi, type BudgetUsage } from "../api/budgetsApi";

/** Įmonės vienos komandiruotės limitas (null — nėra arba neįkeltas). */
export function useTripCostLimit(organizationId: string) {
  const [limit, setLimit] = useState<number | null>(null);
  useEffect(() => {
    budgetsApi
      .getTripCostLimit(organizationId)
      .then(setLimit)
      .catch(() => setLimit(null));
  }, [organizationId]);
  return limit;
}

/** Padalinio biudžeto panaudojimas; klaida (pvz. nėra teisės) — null. */
export function useBudgetUsage(
  departmentId: string | null,
  year: number,
  version?: unknown,
) {
  const [usage, setUsage] = useState<BudgetUsage | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!departmentId) return;
    let alive = true;
    budgetsApi
      .getUsage(departmentId, year)
      .then((u) => alive && setUsage(u))
      .catch(() => alive && setUsage(null));
    return () => {
      alive = false;
    };
  }, [departmentId, year, version, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { usage, reload };
}
