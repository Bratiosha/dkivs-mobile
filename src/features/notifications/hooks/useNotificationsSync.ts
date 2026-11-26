import { useEffect } from "react";
import { AppState } from "react-native";

import { supabase } from "@/lib/supabase";

import { toNotification, type NotificationRow } from "../api/notificationsApi";
import { useNotificationsStore } from "../store";

/**
 * Įkelia pranešimus ir klauso naujų realiu laiku (Supabase Realtime).
 * Grįžus į programėlę iš fono — perkrauna (ryšys galėjo nutrūkti).
 * Montuojama vieną kartą prisijungusio naudotojo išdėstyme.
 */
export function useNotificationsSync(employeeId: string) {
  useEffect(() => {
    const { load, add, reset } = useNotificationsStore.getState();
    load();

    const channel = supabase
      .channel(`notifications:${employeeId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `employee_id=eq.${employeeId}`,
        },
        (payload) => add(toNotification(payload.new as NotificationRow)),
      )
      .subscribe();

    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") load();
    });

    return () => {
      sub.remove();
      supabase.removeChannel(channel);
      reset();
    };
  }, [employeeId]);
}
