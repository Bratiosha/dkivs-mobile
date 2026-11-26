/** Failų tipai, kuriuos priima saugykla (F-05). */
export const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heif",
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  txt: "text/plain",
};

export const ATTACHMENT_MIME_TYPES = [
  ...new Set(Object.values(MIME_BY_EXTENSION)),
];

export const extensionOf = (name: string) =>
  name.includes(".") ? (name.split(".").pop() ?? "").toLowerCase() : "";

export const mimeForName = (
  name: string,
  fallback = "application/octet-stream",
) => MIME_BY_EXTENSION[extensionOf(name)] ?? fallback;

/** Failo plėtinys pagal MIME tipą. */
export const extensionForMime = (mime: string) =>
  Object.entries(MIME_BY_EXTENSION).find(([, m]) => m === mime)?.[0] ?? "bin";

export const isPdf = (pathOrMime: string) =>
  pathOrMime === "application/pdf" || extensionOf(pathOrMime) === "pdf";

export const isImage = (pathOrMime: string) =>
  pathOrMime.startsWith("image/") ||
  ["jpg", "jpeg", "png", "webp", "heic", "heif"].includes(
    extensionOf(pathOrMime),
  );

/** 1536000 → „1,5 MB“ */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

/** Saugus failo pavadinimas saugyklos keliui (be diakritikų ir tarpų). */
export const safeFileName = (name: string) =>
  name
    .normalize?.("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9._-]+/g, "_")
    .slice(-80) || "failas";
