import { toAppError } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

export const DEFAULT_REPORT_DEADLINE_DAYS = 10;

export const deadlinesApi = {
  async getReportDeadlineDays(organizationId: string): Promise<number> {
    const { data, error } = await supabase
      .from("organizations")
      .select("report_deadline_days")
      .eq("id", organizationId)
      .maybeSingle();
    if (error) throw toAppError(error);
    return data?.report_deadline_days ?? DEFAULT_REPORT_DEADLINE_DAYS;
  },

  async setReportDeadlineDays(days: number): Promise<void> {
    const { error } = await supabase.rpc("set_report_deadline_days", {
      p_days: days,
    });
    if (error) throw toAppError(error);
  },
};
