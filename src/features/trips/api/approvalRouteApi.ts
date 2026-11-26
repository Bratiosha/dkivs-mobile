import { toAppError } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

/** Įmonės tvirtinimo maršrutas (F-15). */
export interface ApprovalRoute {
  /** Nuo kokios planuotos sumos reikia antro žingsnio; null — vienas žingsnis */
  threshold: number | null;
  secondApproverRole: "admin" | "finance";
}

export const DEFAULT_ROUTE: ApprovalRoute = {
  threshold: null,
  secondApproverRole: "admin",
};

export const approvalRouteApi = {
  async get(organizationId: string): Promise<ApprovalRoute> {
    const { data, error } = await supabase
      .from("organizations")
      .select("approval_threshold, second_approver_role")
      .eq("id", organizationId)
      .maybeSingle();
    if (error) throw toAppError(error);
    if (!data) return DEFAULT_ROUTE;
    return {
      threshold:
        data.approval_threshold === null
          ? null
          : Number(data.approval_threshold),
      secondApproverRole:
        data.second_approver_role === "finance" ? "finance" : "admin",
    };
  },

  async set(route: ApprovalRoute): Promise<void> {
    const { error } = await supabase.rpc("set_approval_route", {
      p_threshold: route.threshold,
      p_role: route.secondApproverRole,
    });
    if (error) throw toAppError(error);
  },
};
