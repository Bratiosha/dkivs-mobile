import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { useSession } from "@/features/auth";
import { getErrorMessage } from "@/lib/errors";

import { expensesApi } from "../api/expensesApi";
import { tripsApi } from "../api/tripsApi";
import type { ApprovalFilter } from "../types";

/**
 * Įkelia duomenis ir atnaujina kaskart grįžus į ekraną (pvz. pateikus
 * prašymą ar priėmus sprendimą kitame ekrane).
 */
function useFocusedLoad<T>(loader: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await loader());
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }, [loader]);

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

  return { data, error, refreshing, refresh, reload: load };
}

/** Archyvuotos komandiruotės (F-22). */
export function useArchivedTrips() {
  const { data, ...rest } = useFocusedLoad(tripsApi.listArchived);
  return { trips: data, ...rest };
}

/** Prisijungusio darbuotojo prašymai. */
export function useMyTrips() {
  const { user } = useSession();
  const loader = useCallback(() => tripsApi.listMine(user.id), [user.id]);
  const { data, ...rest } = useFocusedLoad(loader);
  return { trips: data, ...rest };
}

/** Kitų darbuotojų prašymai, kuriuos vadovas / admin gali tvirtinti. */
export function useApprovalTrips(filter: ApprovalFilter) {
  const { user } = useSession();
  const loader = useCallback(
    () => tripsApi.listForApproval(user.id, filter, user.role === "admin"),
    [user.id, user.role, filter],
  );
  const { data, ...rest } = useFocusedLoad(loader);
  return { trips: data, ...rest };
}

/** Prisijungusio darbuotojo visų komandiruočių faktinių išlaidų suma. */
export function useMyExpenseTotal() {
  const { user } = useSession();
  const loader = useCallback(
    () => expensesApi.totalForEmployee(user.id),
    [user.id],
  );
  const { data, ...rest } = useFocusedLoad(loader);
  return { total: data, ...rest };
}

/** Vienas prašymas pagal id. */
export function useTrip(id: string) {
  const loader = useCallback(() => tripsApi.get(id), [id]);
  const { data, ...rest } = useFocusedLoad(loader);
  return { trip: data, ...rest };
}
