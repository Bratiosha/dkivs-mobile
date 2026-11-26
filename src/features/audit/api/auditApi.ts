import { toAppError } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

import type { AuditEntityType, AuditEntry } from "../types";

const SELECT = `
  id, trip_id, entity_type, entity_id, action, created_at, old_data, new_data,
  actor:employees!audit_log_actor_id_fkey (first_name, last_name)
`;

interface Row {
  id: number;
  trip_id: string | null;
  entity_type: AuditEntry["entityType"];
  entity_id: string;
  action: AuditEntry["action"];
  created_at: string;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  actor: { first_name: string; last_name: string } | null;
}

const toEntry = (r: Row): AuditEntry => ({
  id: r.id,
  tripId: r.trip_id,
  entityType: r.entity_type,
  entityId: r.entity_id,
  action: r.action,
  actorName: r.actor ? `${r.actor.first_name} ${r.actor.last_name}` : null,
  createdAt: r.created_at,
  oldData: r.old_data,
  newData: r.new_data,
});

export const auditApi = {
  /** Komandiruotės ir jos išlaidų istorija, seniausi pirmi. */
  async listForTrip(tripId: string): Promise<AuditEntry[]> {
    const { data, error } = await supabase
      .from("audit_log")
      .select(SELECT)
      .eq("trip_id", tripId)
      .order("created_at")
      .order("id");
    if (error) throw toAppError(error);
    return (data as unknown as Row[]).map(toEntry);
  },

  /** Visos įmonės žurnalas (tik admin — riboja RLS), naujausi pirmi. */
  async listForOrganization(
    entityType: AuditEntityType | null,
    limit = 100,
  ): Promise<AuditEntry[]> {
    let query = supabase
      .from("audit_log")
      .select(SELECT)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(limit);
    if (entityType) query = query.eq("entity_type", entityType);
    const { data, error } = await query;
    if (error) throw toAppError(error);
    return (data as unknown as Row[]).map(toEntry);
  },
};
