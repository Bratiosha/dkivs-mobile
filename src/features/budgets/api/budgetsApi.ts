import { toAppError } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

export interface BudgetUsage {
  /** Metinis biudžetas; null — nenustatytas */
  budget: number | null;
  /** Patvirtintų komandiruočių planuotos išlaidos */
  approved: number;
  /** Laukiančių sprendimo planuotos išlaidos */
  pending: number;
}

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

export const budgetsApi = {
  /** Įmonės vienos komandiruotės limitas; null — nenustatytas. */
  async getTripCostLimit(organizationId: string): Promise<number | null> {
    const { data, error } = await supabase
      .from("organizations")
      .select("trip_cost_limit")
      .eq("id", organizationId)
      .maybeSingle();
    if (error) throw toAppError(error);
    return num(data?.trip_cost_limit);
  },

  async setTripCostLimit(amount: number | null): Promise<void> {
    const { error } = await supabase.rpc("set_trip_cost_limit", {
      p_amount: amount,
    });
    if (error) throw toAppError(error);
  },

  async setDepartmentBudget(id: string, amount: number | null): Promise<void> {
    const { error } = await supabase.rpc("set_department_budget", {
      p_id: id,
      p_amount: amount,
    });
    if (error) throw toAppError(error);
  },

  /** Padalinio biudžeto panaudojimas metams (admin, buhalteris, vadovas). */
  async getUsage(departmentId: string, year: number): Promise<BudgetUsage> {
    const { data, error } = await supabase
      .rpc("department_budget_usage", {
        p_department_id: departmentId,
        p_year: year,
      })
      .single<{ budget: unknown; approved: unknown; pending: unknown }>();
    if (error) throw toAppError(error);
    return {
      budget: num(data.budget),
      approved: num(data.approved) ?? 0,
      pending: num(data.pending) ?? 0,
    };
  },
};
