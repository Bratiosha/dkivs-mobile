/**
 * Pagrindiniai domeno tipai. Sistema yra multi-tenant:
 * kiekviena įmonė (Organization) turi savo padalinius ir naudotojus.
 */

export type Role = "employee" | "manager" | "finance" | "admin";

export type UserStatus = "invited" | "active" | "disabled";

export interface Organization {
  id: string;
  name: string;
  /** Trumpas įmonės kodas, naudojamas pakvietimų koduose (pvz. BLT). */
  code: string;
}

export interface Department {
  id: string;
  organizationId: string;
  name: string;
}

export interface User {
  id: string;
  organizationId: string;
  departmentId: string;
  firstName: string;
  lastName: string;
  email: string;
  position: string;
  role: Role;
  status: UserStatus;
  /** Prisijungta su laikinu slaptažodžiu — pirmiausia reikia jį pakeisti. */
  mustChangePassword: boolean;
}

/** returned — vadovas grąžino darbuotojui tikslinti */
export type TripStatus =
  "pending" | "returned" | "approved" | "rejected" | "cancelled";

export type TransportType =
  "own_car" | "company_car" | "plane" | "public_transport" | "other";

/** Trumpa informacija apie darbuotoją, rodoma prie prašymo. */
export interface EmployeeSummary {
  id: string;
  firstName: string;
  lastName: string;
  position: string;
}

/** Komandiruotės prašymas (SR-01, SR-02). */
export interface TripRequest {
  id: string;
  /** Registracijos numeris, pvz. BLT-K-2026-0007 (F-13) */
  regNumber: string;
  employee: EmployeeSummary;
  departmentId: string;
  departmentName: string;
  /** Miestas */
  destination: string;
  country: string;
  /** Trumpas tikslas, rodomas sąraše */
  purpose: string;
  /** Išsamus aprašymas: ką veiks, darbotvarkė */
  description: string;
  /** Priimanti organizacija / klientas */
  hostOrganization: string;
  expectedResults: string;
  /** YYYY-MM-DD */
  startDate: string;
  /** YYYY-MM-DD */
  endDate: string;
  /** Vienas ar keli transporto būdai */
  transports: TransportType[];
  /** Įrašytas būdas, kai pasirinkta „Kita“ */
  transportOther: string;
  accommodationNeeded: boolean;
  advanceNeeded: boolean;
  /** Kas pavaduos nesant */
  substitute: string;
  /** Eurais; null — nenurodyta */
  costTransport: number | null;
  costAccommodation: number | null;
  costOther: number | null;
  /** Suma, skaičiuojama DB */
  estimatedCost: number | null;
  notes: string;
  status: TripStatus;
  /** Pirmas tvirtinimo žingsnis (F-15); null — dar nepatvirtinta */
  firstApprovedBy: EmployeeSummary | null;
  /** ISO data */
  firstApprovedAt: string | null;
  decidedBy: EmployeeSummary | null;
  /** ISO data */
  decidedAt: string | null;
  decisionComment: string | null;
  /** Išlaidų ataskaitos būsena (tik patvirtintai komandiruotei) */
  reportStatus: ReportStatus;
  /** ISO data */
  reportSubmittedAt: string | null;
  reportReviewedBy: EmployeeSummary | null;
  /** ISO data */
  reportReviewedAt: string | null;
  /** Buhalterio komentaras (pvz. kodėl grąžinta) */
  reportComment: string | null;
  /** ISO data */
  paidAt: string | null;
  /**
   * Dienpinigiai, užfiksuoti pateikiant ataskaitą (null — dar nepateikta,
   * tada skaičiuojama pagal dabartines normas).
   */
  perDiemDays: number | null;
  perDiemRate: number | null;
  perDiemAmount: number | null;
  /** Išmokėtas avansas eurais (įrašo buhalteris); null — avanso nebuvo */
  advanceAmount: number | null;
  /** ISO data */
  advancePaidAt: string | null;
  /** ISO data */
  createdAt: string;
  /** Archyvavimo laikas (F-22); null — aktyvi */
  archivedAt: string | null;
}

/** Maksimali dienpinigių norma šaliai (Vyriausybės nutarimas Nr. 526). */
export interface PerDiemRate {
  /** Trumpas pavadinimas, saugomas TripRequest.country */
  country: string;
  officialName: string;
  /** Eurais per dieną */
  amount: number;
  /** „Kita valstybė“ — šalims, kurių sąraše nėra */
  isFallback: boolean;
}

/**
 * open — pildoma; submitted — pateikta buhalteriui; returned — grąžinta
 * taisyti; verified — patikrinta; paid — apmokėta.
 */
export type ReportStatus =
  "open" | "submitted" | "returned" | "verified" | "paid";

export type ExpenseCategory =
  | "transport"
  | "fuel"
  | "parking"
  | "tolls"
  | "accommodation"
  | "meals"
  | "event_fee"
  | "visa_insurance"
  | "other";

/** Faktinė komandiruotės išlaida su kvito nuotrauka. */
export interface TripExpense {
  id: string;
  tripId: string;
  employeeId: string;
  category: ExpenseCategory;
  /** Darbuotojo įrašyta kategorija, kai pasirinkta „Kita“ */
  categoryOther: string;
  /** Eurais (užsienio valiutai — perskaičiuota pagal kursą) */
  amount: number;
  /** ISO kodas, pvz. EUR, USD (F-07) */
  currency: string;
  /** Suma originalia valiuta; null — eurais */
  amountOriginal: number | null;
  /** 1 EUR = exchangeRate valiutos; null — eurais */
  exchangeRate: number | null;
  /** Buhalterio pastaba šiam įrašui; null — nepažymėta */
  reviewComment: string | null;
  /** YYYY-MM-DD */
  spentOn: string;
  description: string;
  /** Laikina (1 val.) nuoroda į kvito nuotrauką; null — kvito nėra */
  receiptUrl: string | null;
  receiptPath: string | null;
}

/**
 * Prisijungusio naudotojo sesija su visu kontekstu.
 * Tokenus saugo ir atnaujina Supabase klientas, todėl jų čia nėra.
 */
export interface Session {
  user: User;
  organization: Organization;
  department: Department;
}
