import type {
  ExpenseCategory,
  ReportStatus,
  TransportType,
  TripStatus,
} from "@/types/domain";

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  open: "Pildoma",
  submitted: "Laukia patikrinimo",
  returned: "Grąžinta taisyti",
  verified: "Patikrinta",
  paid: "Apmokėta",
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  transport: "Kelionė (bilietai, taksi)",
  fuel: "Kuras",
  parking: "Parkavimas",
  tolls: "Kelių mokesčiai",
  accommodation: "Apgyvendinimas",
  meals: "Maitinimas",
  event_fee: "Renginio / konferencijos mokestis",
  visa_insurance: "Viza, draudimas",
  other: "Kita",
};

/** Kategorijos pavadinimas: „Kita“ — darbuotojo įrašytas. */
export const expenseCategoryLabel = (e: {
  category: ExpenseCategory;
  categoryOther?: string;
}) =>
  e.category === "other" && e.categoryOther?.trim()
    ? e.categoryOther.trim()
    : EXPENSE_CATEGORY_LABELS[e.category];

export const TRIP_STATUS_LABELS: Record<TripStatus, string> = {
  pending: "Laukia sprendimo",
  returned: "Grąžinta tikslinti",
  approved: "Patvirtinta",
  rejected: "Atmesta",
  cancelled: "Atšaukta",
};

/** [„plane“, „public_transport“] → „Lėktuvas, Traukinys / autobusas“ */
export const formatTransports = (list: TransportType[], other = "") =>
  list
    .map((t) =>
      t === "other" && other.trim() ? other.trim() : TRANSPORT_LABELS[t],
    )
    .join(", ");

export const TRANSPORT_LABELS: Record<TransportType, string> = {
  own_car: "Nuosavas automobilis",
  company_car: "Tarnybinis automobilis",
  plane: "Lėktuvas",
  public_transport: "Traukinys / autobusas",
  other: "Kita",
};
