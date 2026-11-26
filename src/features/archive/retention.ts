import type { TripRequest } from "@/types/domain";

/** Saugoti iki (YYYY-MM-DD): grįžimo data + N metų. */
export function retainUntil(endDate: string, years: number): string {
  const [y, m, d] = endDate.split("-").map(Number);
  return new Date(Date.UTC(y + years, m - 1, d)).toISOString().slice(0, 10);
}

export const isFinished = (t: Pick<TripRequest, "status" | "reportStatus">) =>
  t.status === "rejected" ||
  t.status === "cancelled" ||
  (t.status === "approved" && t.reportStatus === "paid");
