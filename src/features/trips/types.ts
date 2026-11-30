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
  transports: TransportType[];
  transportOther: string;
  accommodationNeeded: boolean;
  advanceNeeded: boolean;
  substitute: string;
  costTransport: number | null;
  costAccommodation: number | null;
  costOther: number | null;
  notes: string;
}

/**
 * Tvirtinimų sąrašo filtras: pending / decided — vadovams;
 * report_submitted / report_verified / approved — finansams.
 */
export type ApprovalFilter =
  | "pending"
  /** Laukia antro patvirtinimo (F-15) */
  | "second_step"
  | "decided"
  | "approved"
  | "report_submitted"
  | "report_verified";
