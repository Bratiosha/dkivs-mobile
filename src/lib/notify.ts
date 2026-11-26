import { supabase } from "@/lib/supabase";

/** Atitinka supabase/functions/notify įvykius. */
export type TripEvent =
  | "trip_submitted"
  | "trip_first_approved"
  | "trip_decided"
  | "report_submitted"
  | "report_reviewed";

/**
 * Praneša susijusiems žmonėms apie įvykį (push). Kam siųsti, nusprendžia
 * serveris. Kviečiama po sėkmingo veiksmo ir jo neblokuoja: jei pranešimas
 * nepavyksta, pats veiksmas vis tiek atliktas.
 */
export function notifyTripEvent(event: TripEvent, tripId: string): void {
  supabase.functions
    .invoke("notify", { body: { event, tripId } })
    .catch(() => undefined);
}
