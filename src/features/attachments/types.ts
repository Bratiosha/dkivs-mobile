/** Komandiruotės priedas (F-05): kvietimas, darbotvarkė, bilietai… */
export interface TripAttachment {
  id: string;
  tripId: string;
  uploadedById: string;
  uploadedByName: string;
  fileName: string;
  filePath: string;
  mimeType: string;
  sizeBytes: number;
  /** ISO data */
  createdAt: string;
  /** Laikina (1 val.) nuoroda; null — nepavyko gauti */
  url: string | null;
}

export interface PickedFile {
  uri: string;
  name: string;
  mimeType: string;
  size: number;
}
