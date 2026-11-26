export { templatesApi } from "./api/templatesApi";
export {
  DocumentPaper,
  DocumentPreviewModal,
} from "./components/DocumentPreview";
export { TripDocumentsCard } from "./components/TripDocumentsCard";
export { DEFAULT_TEMPLATES, DOCUMENT_KIND_LABELS } from "./defaults";
export { PLACEHOLDERS } from "./placeholders";
export {
  buildDocument,
  buildDocumentHtml,
  documentToHtml,
  unknownPlaceholders,
  type DocumentModel,
} from "./render";
export { SAMPLE_TRIP } from "./sample";
export type { DocumentKind, DocumentTemplate } from "./types";
