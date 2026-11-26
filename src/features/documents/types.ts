export type DocumentKind = "trip_order" | "trip_certificate";

export interface DocumentTemplate {
  kind: DocumentKind;
  title: string;
  /** Tekstas su žymomis {{raktas}}; „# “ — antraštė, tuščia eilutė — pastraipa */
  body: string;
  /** false — numatytasis programėlės šablonas */
  custom: boolean;
}
