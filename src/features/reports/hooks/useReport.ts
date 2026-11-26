import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { usePerDiemRates } from "@/features/trips";
import { getErrorMessage } from "@/lib/errors";

import { reportsApi } from "../api/reportsApi";
import type { ReportPeriod, ReportTrip } from "../types";

/** Laikotarpio komandiruotės ataskaitai; atnaujinama grįžus į ekraną. */
export function useReport(period: ReportPeriod) {
  const rates = usePerDiemRates();
  const [trips, setTrips] = useState<ReportTrip[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setTrips(await reportsApi.listTrips(period, rates));
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }, [period, rates]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return { trips, error, refreshing, refresh };
}
