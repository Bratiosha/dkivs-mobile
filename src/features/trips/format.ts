import type { BadgeTone } from "@/components/ui";
import type { ReportStatus, TripStatus } from "@/types/domain";

// Laukiančios būsenos — gintaro (kaip „boarding“ švieslentėje)
export const REPORT_STATUS_TONES: Record<ReportStatus, BadgeTone> = {
  open: "neutral",
  submitted: "signal",
  returned: "danger",
  verified: "brand",
  paid: "success",
};

/** 1234.5 → „1234,50 €“ */
export const formatMoney = (value: number) =>
  `${value.toFixed(2).replace(".", ",")} €`;

/** ISO laikas → „2026-10-29 14:05“ (vietos laiku). */
export const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const STATUS_TONES: Record<TripStatus, BadgeTone> = {
  pending: "signal",
  // Laukia darbuotojo veiksmų
  returned: "brand",
  approved: "success",
  rejected: "danger",
  cancelled: "neutral",
};
