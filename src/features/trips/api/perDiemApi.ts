import { toAppError } from "@/lib/errors";
import { supabase } from "@/lib/supabase";
import type { PerDiemRate } from "@/types/domain";

interface RateRow {
  country: string;
  official_name: string;
  amount: number | string;
  is_fallback: boolean;
}

// Normos keičiasi retai — įkeliamos vieną kartą per programėlės paleidimą
let cache: Promise<PerDiemRate[]> | null = null;

export const perDiemApi = {
  /** Visos šalių normos, abėcėlės tvarka („Kita valstybė“ — gale). */
  list(): Promise<PerDiemRate[]> {
    cache ??= (async () => {
      const { data, error } = await supabase
        .from("per_diem_rates")
        .select("country, official_name, amount, is_fallback");
      if (error) throw toAppError(error);
      return (data as RateRow[])
        .map((r) => ({
          country: r.country,
          officialName: r.official_name,
          amount: Number(r.amount),
          isFallback: r.is_fallback,
        }))
        .sort(
          (a, b) =>
            Number(a.isFallback) - Number(b.isFallback) ||
            a.country.localeCompare(b.country, "lt"),
        );
    })().catch((e) => {
      // Nepavykus — bandyti dar kartą kitą kartą
      cache = null;
      throw e;
    });
    return cache;
  },
};
