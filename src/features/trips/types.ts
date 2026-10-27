import type { TransportType } from "@/types/domain";

export interface CreateTripInput {
  destination: string;
  country: string;
  purpose: string;
  description: string;
  hostOrganization: string;
  expectedResults: string;
  /** YYYY-MM-DD */
  startDate: string;
  /** YYYY-MM-DD */
  endDate: string;
  transport: TransportType;
  accommodationNeeded: boolean;
  advanceNeeded: boolean;
  substitute: string;
  costTransport: number | null;
  costAccommodation: number | null;
  costOther: number | null;
  notes: string;
}

/**
 * Tvirtinimų sąrašo filtras: pending / decided — vadovams,
 * approved — finansams (išlaidų tikrinimui).
 */
export type ApprovalFilter = "pending" | "decided" | "approved";
