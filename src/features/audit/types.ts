export type AuditEntityType =
  | "trip_request"
  | "trip_expense"
  | "trip_attachment"
  | "employee"
  | "department";
export type AuditAction = "insert" | "update" | "delete";

/** Vienas audit_log įrašas (F-12). */
export interface AuditEntry {
  id: number;
  tripId: string | null;
  entityType: AuditEntityType;
  entityId: string;
  action: AuditAction;
  /** null — sistemos veiksmas */
  actorName: string | null;
  /** ISO data */
  createdAt: string;
  oldData: Record<string, unknown> | null;
  newData: Record<string, unknown> | null;
}

/** Žmogui suprantamas įrašo aprašymas. */
export interface AuditEvent {
  entry: AuditEntry;
  title: string;
  /** Pakeisti laukai: „Miestas: Ryga → Vilnius“ */
  changes: string[];
  /** Prašymo versija (F-17); tik turinio pakeitimams */
  version: number | null;
}
