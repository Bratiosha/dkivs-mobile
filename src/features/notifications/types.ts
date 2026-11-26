/** Pranešimas programėlėje (F-09). */
export interface AppNotification {
  id: string;
  tripId: string | null;
  title: string;
  body: string;
  /** ISO data */
  createdAt: string;
  /** ISO data; null — neperskaitytas */
  readAt: string | null;
}
