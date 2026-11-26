import { FunctionsHttpError } from "@supabase/supabase-js";

import { AppError, isAppErrorCode } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

/**
 * Supabase Edge Function iškvietimas. Funkcijos klaidas grąžina kaip
 * { error: AppErrorCode } — jos paverčiamos AppError.
 */
export async function invokeFunction<T>(
  name: string,
  body: object,
): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(name, { body });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const payload = await error.context.json().catch(() => null);
      if (isAppErrorCode(payload?.error)) throw new AppError(payload.error);
    }
    throw new AppError("UNKNOWN");
  }
  if (!data) throw new AppError("UNKNOWN");
  return data;
}
