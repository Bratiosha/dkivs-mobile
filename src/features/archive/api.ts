import { attachmentsApi } from "@/features/attachments";
import { expensesApi } from "@/features/trips/api/expensesApi";
import { AppError, toAppError } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

export interface ArchivePolicy {
  /** Po kiek dienų užbaigta komandiruotė archyvuojama */
  archiveAfterDays: number;
  /** Saugojimo terminas metais nuo grįžimo datos */
  retentionYears: number;
}

export const DEFAULT_POLICY: ArchivePolicy = {
  archiveAfterDays: 90,
  retentionYears: 10,
};

export const archiveApi = {
  async getPolicy(organizationId: string): Promise<ArchivePolicy> {
    const { data, error } = await supabase
      .from("organizations")
      .select("archive_after_days, retention_years")
      .eq("id", organizationId)
      .maybeSingle();
    if (error) throw toAppError(error);
    return data
      ? {
          archiveAfterDays: data.archive_after_days,
          retentionYears: data.retention_years,
        }
      : DEFAULT_POLICY;
  },

  async setPolicy(policy: ArchivePolicy): Promise<void> {
    const { error } = await supabase.rpc("set_archive_policy", {
      p_archive_after_days: policy.archiveAfterDays,
      p_retention_years: policy.retentionYears,
    });
    if (error) throw toAppError(error);
  },

  async setArchived(tripId: string, archived: boolean): Promise<void> {
    const { error } = await supabase.rpc("set_trip_archived", {
      p_id: tripId,
      p_archived: archived,
    });
    if (error) throw toAppError(error);
  },

  /**
   * Sunaikina komandiruotę suėjus saugojimo terminui: pirmiausia kvitų ir
   * priedų failus, tada įrašus (DB patikrina terminą dar kartą).
   */
  async purge(tripId: string): Promise<void> {
    const [expenses, attachments] = await Promise.all([
      expensesApi.listForTrip(tripId),
      attachmentsApi.listForTrip(tripId),
    ]);
    const receiptPaths = expenses.flatMap((e) =>
      e.receiptPath ? [e.receiptPath] : [],
    );
    const filePaths = attachments.map((a) => a.filePath);
    if (receiptPaths.length) {
      const { error } = await supabase.storage
        .from("receipts")
        .remove(receiptPaths);
      if (error) throw new AppError("FORBIDDEN");
    }
    if (filePaths.length) {
      const { error } = await supabase.storage
        .from("attachments")
        .remove(filePaths);
      if (error) throw new AppError("FORBIDDEN");
    }
    const { error } = await supabase.rpc("purge_trip", { p_id: tripId });
    if (error) throw toAppError(error);
  },
};
