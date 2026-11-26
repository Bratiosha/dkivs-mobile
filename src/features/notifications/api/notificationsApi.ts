import { toAppError } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

import type { AppNotification } from "../types";

export interface NotificationRow {
  id: string;
  trip_id: string | null;
  title: string;
  body: string;
  created_at: string;
  read_at: string | null;
}

export const toNotification = (r: NotificationRow): AppNotification => ({
  id: r.id,
  tripId: r.trip_id,
  title: r.title,
  body: r.body,
  createdAt: r.created_at,
  readAt: r.read_at,
});

export const notificationsApi = {
  /** Naujausi savo pranešimai (kitų nemato — RLS). */
  async list(limit = 50): Promise<AppNotification[]> {
    const { data, error } = await supabase
      .from("notifications")
      .select("id, trip_id, title, body, created_at, read_at")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw toAppError(error);
    return (data as NotificationRow[]).map(toNotification);
  },

  /** ids null — visus. */
  async markRead(ids: string[] | null): Promise<void> {
    const { error } = await supabase.rpc("mark_notifications_read", {
      p_ids: ids,
    });
    if (error) throw toAppError(error);
  },
};
