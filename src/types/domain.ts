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

export type TripStatus = "pending" | "approved" | "rejected" | "cancelled";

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
  transport: TransportType;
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
  decidedBy: EmployeeSummary | null;
  /** ISO data */
  decidedAt: string | null;
  decisionComment: string | null;
  /** ISO data */
  createdAt: string;
}

export type ExpenseCategory =
  "transport" | "fuel" | "accommodation" | "meals" | "other";

/** Faktinė komandiruotės išlaida su kvito nuotrauka. */
export interface TripExpense {
  id: string;
  tripId: string;
  employeeId: string;
  category: ExpenseCategory;
  /** Eurais */
  amount: number;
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
