import { AppError, toAppError } from "@/lib/errors";
import { notifyTripEvent } from "@/lib/notify";
import { supabase } from "@/lib/supabase";
import type { EmployeeSummary, TripRequest } from "@/types/domain";

import type { ApprovalFilter, CreateTripInput } from "../types";

// Du ryšiai su employees (pateikė / sprendė), todėl nurodomas FK pavadinimas
const TRIP_SELECT = `
  id, reg_number, department_id, destination, country, purpose, description,
  host_organization, expected_results, start_date, end_date, transports, transport_other,
  accommodation_needed, advance_needed, substitute,
  cost_transport, cost_accommodation, cost_other, estimated_cost, notes,
  status, decided_at, decision_comment, created_at, first_approved_at, archived_at,
  report_status, report_submitted_at, report_reviewed_at, report_comment, paid_at,
  per_diem_days, per_diem_rate, per_diem_amount, advance_amount, advance_paid_at,
  employee:employees!trip_requests_employee_id_fkey (id, first_name, last_name, position),
  decider:employees!trip_requests_decided_by_fkey (id, first_name, last_name, position),
  first_approver:employees!trip_requests_first_approved_by_fkey (id, first_name, last_name, position),
  reviewer:employees!trip_requests_report_reviewed_by_fkey (id, first_name, last_name, position),
  department:departments (name)
`;

interface EmployeeRow {
  id: string;
  first_name: string;
  last_name: string;
  position: string;
}

// Be sugeneruotų Supabase tipų eilutė aprašoma ranka
interface TripRow {
  id: string;
  reg_number: string;
  department_id: string;
  destination: string;
  country: string;
  purpose: string;
  description: string;
  host_organization: string;
  expected_results: string;
  start_date: string;
  end_date: string;
  transports: TripRequest["transports"];
  transport_other: string;
  accommodation_needed: boolean;
  advance_needed: boolean;
  substitute: string;
  cost_transport: number | string | null;
  cost_accommodation: number | string | null;
  cost_other: number | string | null;
  estimated_cost: number | string | null;
  notes: string;
  status: TripRequest["status"];
  decided_at: string | null;
  decision_comment: string | null;
  created_at: string;
  report_status: TripRequest["reportStatus"];
  report_submitted_at: string | null;
  report_reviewed_at: string | null;
  report_comment: string | null;
  paid_at: string | null;
  per_diem_days: number | null;
  per_diem_rate: number | string | null;
  per_diem_amount: number | string | null;
  advance_amount: number | string | null;
  advance_paid_at: string | null;
  employee: EmployeeRow | null;
  decider: EmployeeRow | null;
  first_approver: EmployeeRow | null;
  first_approved_at: string | null;
  archived_at: string | null;
  reviewer: EmployeeRow | null;
  department: { name: string } | null;
}

// Postgres numeric gali ateiti kaip tekstas
const toMoney = (v: number | string | null) => (v === null ? null : Number(v));

const toEmployee = (row: EmployeeRow): EmployeeSummary => ({
  id: row.id,
  firstName: row.first_name,
  lastName: row.last_name,
  position: row.position,
});

const toTripRequest = (row: TripRow): TripRequest => ({
  id: row.id,
  regNumber: row.reg_number,
  // Pateikėjas visada matomas tam, kas mato prašymą (tos pačios įmonės RLS)
  employee: row.employee
    ? toEmployee(row.employee)
    : { id: "", firstName: "", lastName: "", position: "" },
  departmentId: row.department_id,
  departmentName: row.department?.name ?? "",
  destination: row.destination,
  country: row.country,
  purpose: row.purpose,
  description: row.description,
  hostOrganization: row.host_organization,
  expectedResults: row.expected_results,
  startDate: row.start_date,
  endDate: row.end_date,
  transports: row.transports,
  transportOther: row.transport_other,
  accommodationNeeded: row.accommodation_needed,
  advanceNeeded: row.advance_needed,
  substitute: row.substitute,
  costTransport: toMoney(row.cost_transport),
  costAccommodation: toMoney(row.cost_accommodation),
  costOther: toMoney(row.cost_other),
  estimatedCost: toMoney(row.estimated_cost),
  notes: row.notes,
  status: row.status,
  firstApprovedBy: row.first_approver ? toEmployee(row.first_approver) : null,
  firstApprovedAt: row.first_approved_at,
  decidedBy: row.decider ? toEmployee(row.decider) : null,
  decidedAt: row.decided_at,
  decisionComment: row.decision_comment,
  reportStatus: row.report_status,
  reportSubmittedAt: row.report_submitted_at,
  reportReviewedBy: row.reviewer ? toEmployee(row.reviewer) : null,
  reportReviewedAt: row.report_reviewed_at,
  reportComment: row.report_comment,
  paidAt: row.paid_at,
  perDiemDays: row.per_diem_days,
  perDiemRate: toMoney(row.per_diem_rate),
  perDiemAmount: toMoney(row.per_diem_amount),
  advanceAmount: toMoney(row.advance_amount),
  advancePaidAt: row.advance_paid_at,
  createdAt: row.created_at,
  archivedAt: row.archived_at,
});

const rows = (data: unknown) => (data as TripRow[]).map(toTripRequest);

export const tripsApi = {
  /** Prisijungusio darbuotojo prašymai, naujausi viršuje. */
  async listMine(employeeId: string): Promise<TripRequest[]> {
    const { data, error } = await supabase
      .from("trip_requests")
      .select(TRIP_SELECT)
      .eq("employee_id", employeeId)
      .is("archived_at", null)
      .order("created_at", { ascending: false });
    if (error) throw toAppError(error);
    return rows(data);
  },

  /**
   * Kitų darbuotojų prašymai tvirtinimui. Kuriuos matyti (padalinio ar visos
   * įmonės), nusprendžia RLS; savo prašymai neįtraukiami.
   */
  async listForApproval(
    employeeId: string,
    filter: ApprovalFilter,
    includeSecondStep = false,
  ): Promise<TripRequest[]> {
    let query = supabase
      .from("trip_requests")
      .select(TRIP_SELECT)
      .neq("employee_id", employeeId)
      .is("archived_at", null);
    if (filter === "pending") {
      // Vadovui — tik pirmo žingsnio; admin mato visus laukiančius
      query = query.eq("status", "pending").order("start_date");
      if (!includeSecondStep) query = query.is("first_approved_by", null);
    } else if (filter === "second_step") {
      query = query
        .eq("status", "pending")
        .not("first_approved_by", "is", null)
        .order("start_date");
    } else if (filter === "approved") {
      query = query
        .eq("status", "approved")
        .order("start_date", { ascending: false })
        .limit(100);
    } else if (filter === "report_submitted" || filter === "report_verified") {
      // Finansams: ataskaitos, laukiančios patikrinimo / apmokėjimo
      query = query
        .eq("status", "approved")
        .eq(
          "report_status",
          filter === "report_submitted" ? "submitted" : "verified",
        )
        .order("report_submitted_at");
    } else {
      query = query
        .in("status", ["approved", "rejected", "returned"])
        .order("decided_at", { ascending: false })
        .limit(50);
    }
    const { data, error } = await query;
    if (error) throw toAppError(error);
    return rows(data);
  },

  /** Archyvuotos komandiruotės, kurias naudotojas mato (RLS), naujausios viršuje. */
  async listArchived(): Promise<TripRequest[]> {
    const { data, error } = await supabase
      .from("trip_requests")
      .select(TRIP_SELECT)
      .not("archived_at", "is", null)
      .order("end_date", { ascending: false })
      .limit(300);
    if (error) throw toAppError(error);
    return rows(data);
  },

  async get(id: string): Promise<TripRequest> {
    const { data, error } = await supabase
      .from("trip_requests")
      .select(TRIP_SELECT)
      .eq("id", id)
      .maybeSingle();
    if (error) throw toAppError(error);
    if (!data) throw new AppError("NOT_FOUND");
    return toTripRequest(data as unknown as TripRow);
  },

  /**
   * Pateikia prašymą. Darbuotoją, įmonę, padalinį ir būseną nustato DB
   * trigeris (supabase/migrations/20261028000000_trip_requests.sql).
   */
  async create(input: CreateTripInput): Promise<void> {
    const { data, error } = await supabase
      .from("trip_requests")
      .insert({
        destination: input.destination,
        country: input.country,
        purpose: input.purpose,
        description: input.description,
        host_organization: input.hostOrganization,
        expected_results: input.expectedResults,
        start_date: input.startDate,
        end_date: input.endDate,
        transports: input.transports,
        transport_other: input.transports.includes("other")
          ? input.transportOther
          : "",
        accommodation_needed: input.accommodationNeeded,
        advance_needed: input.advanceNeeded,
        substitute: input.substitute,
        cost_transport: input.costTransport,
        cost_accommodation: input.costAccommodation,
        cost_other: input.costOther,
        notes: input.notes,
      })
      .select("id")
      .single();
    if (error) throw toAppError(error);
    notifyTripEvent("trip_submitted", data.id);
  },

  /** Vadovas / admin patvirtina arba atmeta. Teises tikrina DB funkcija. */
  async decide(id: string, approve: boolean, comment: string): Promise<void> {
    const { error } = await supabase.rpc("decide_trip_request", {
      p_id: id,
      p_approve: approve,
      p_comment: comment,
    });
    if (error) throw toAppError(error);
    // Patvirtinus 1 žingsnį prašymas lieka laukti antro tvirtintojo (F-15)
    const { data } = await supabase
      .from("trip_requests")
      .select("status")
      .eq("id", id)
      .maybeSingle();
    notifyTripEvent(
      approve && data?.status === "pending"
        ? "trip_first_approved"
        : "trip_decided",
      id,
    );
  },

  /** Darbuotojas pateikia išlaidų ataskaitą buhalteriui; išlaidos užrakinamos. */
  async submitReport(id: string): Promise<void> {
    const { error } = await supabase.rpc("submit_trip_report", { p_id: id });
    if (error) throw toAppError(error);
    notifyTripEvent("report_submitted", id);
  },

  /** Finansai / admin: patikrinti, grąžinti taisyti arba pažymėti apmokėta. */
  async reviewReport(
    id: string,
    action: "verify" | "return" | "pay",
    comment = "",
  ): Promise<void> {
    const { error } = await supabase.rpc("review_trip_report", {
      p_id: id,
      p_action: action,
      p_comment: comment,
    });
    if (error) throw toAppError(error);
    notifyTripEvent("report_reviewed", id);
  },

  /** Vadovas / admin grąžina prašymą darbuotojui tikslinti (F-02). */
  async returnForChanges(id: string, comment: string): Promise<void> {
    const { error } = await supabase.rpc("return_trip_request", {
      p_id: id,
      p_comment: comment,
    });
    if (error) throw toAppError(error);
    notifyTripEvent("trip_decided", id);
  },

  /**
   * Darbuotojas pataiso laukiantį ar grąžintą prašymą ir pateikia iš naujo —
   * jis vėl laukia vadovo sprendimo.
   */
  async resubmit(id: string, input: CreateTripInput): Promise<void> {
    const { error } = await supabase.rpc("resubmit_trip_request", {
      p_id: id,
      p_data: {
        destination: input.destination,
        country: input.country,
        purpose: input.purpose,
        description: input.description,
        host_organization: input.hostOrganization,
        expected_results: input.expectedResults,
        start_date: input.startDate,
        end_date: input.endDate,
        transports: input.transports,
        transport_other: input.transports.includes("other")
          ? input.transportOther
          : "",
        accommodation_needed: input.accommodationNeeded,
        advance_needed: input.advanceNeeded,
        substitute: input.substitute,
        cost_transport: input.costTransport,
        cost_accommodation: input.costAccommodation,
        cost_other: input.costOther,
        notes: input.notes,
      },
    });
    if (error) throw toAppError(error);
    notifyTripEvent("trip_submitted", id);
  },

  /** Buhalteris / admin įrašo išmokėtą avansą (0 — pašalina įrašą). */
  async recordAdvance(id: string, amount: number): Promise<void> {
    const { error } = await supabase.rpc("record_trip_advance", {
      p_id: id,
      p_amount: amount,
    });
    if (error) throw toAppError(error);
  },

  /** Darbuotojas atšaukia savo dar nepatvirtintą prašymą. */
  async cancel(id: string): Promise<void> {
    const { error } = await supabase.rpc("cancel_trip_request", { p_id: id });
    if (error) throw toAppError(error);
  },
};
