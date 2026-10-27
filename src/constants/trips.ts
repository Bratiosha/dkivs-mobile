import type {
  ExpenseCategory,
  TransportType,
  TripStatus,
} from "@/types/domain";

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  transport: "Kelionė (bilietai, taksi)",
  fuel: "Kuras",
  accommodation: "Apgyvendinimas",
  meals: "Maitinimas",
  other: "Kita",
};

export const TRIP_STATUS_LABELS: Record<TripStatus, string> = {
  pending: "Laukia sprendimo",
  approved: "Patvirtinta",
  rejected: "Atmesta",
  cancelled: "Atšaukta",
};

export const TRANSPORT_LABELS: Record<TransportType, string> = {
  own_car: "Nuosavas automobilis",
  company_car: "Tarnybinis automobilis",
  plane: "Lėktuvas",
  public_transport: "Traukinys / autobusas",
  other: "Kita",
};
