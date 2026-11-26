import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { getErrorMessage } from "@/lib/errors";

import { auditApi } from "../api/auditApi";
import { describeEntries } from "../describe";
import type { AuditEntityType, AuditEvent } from "../types";

function useAuditLoad(loader: () => Promise<AuditEvent[]>) {
  const [events, setEvents] = useState<AuditEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setEvents(await loader());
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

  return { events, error, refreshing, refresh, reload: load };
}

/** Komandiruotės istorija (F-12) su prašymo versijomis (F-17). */
export function useTripHistory(tripId: string, version: unknown) {
  const loader = useCallback(
    async () => describeEntries(await auditApi.listForTrip(tripId)),
    // version — perkrauti, kai komandiruotė pasikeičia ekrane
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tripId, version],
  );
  return useAuditLoad(loader);
}

/** Įmonės veiksmų žurnalas adminui, naujausi viršuje. */
export function useOrganizationLog(entityType: AuditEntityType | null) {
  const loader = useCallback(async () => {
    const entries = await auditApi.listForOrganization(entityType);
    // Versijos skaičiuojamos chronologiškai, rodomos atvirkščiai
    return describeEntries([...entries].reverse()).reverse();
  }, [entityType]);
  return useAuditLoad(loader);
}
