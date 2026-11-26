import { getFullName } from "@/utils/user";

import { PLACEHOLDERS, type DocumentContext } from "./placeholders";

const escape = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const SIGNATURES = "\u0000SIGNATURES\u0000";

/** {{žyma}} → reikšmė; nežinomos žymos paliekamos, kad būtų matyti klaida. */
export function fillPlaceholders(body: string, ctx: DocumentContext): string {
  const values = new Map(PLACEHOLDERS.map((p) => [p.key, p.value(ctx)]));
  return body.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (match, key: string) =>
    key === "parasai" ? SIGNATURES : (values.get(key) ?? match),
  );
}

/** Nežinomos žymos šablone (redaktoriaus įspėjimui). */
export function unknownPlaceholders(body: string): string[] {
  const known = new Set(PLACEHOLDERS.map((p) => p.key));
  return [
    ...new Set(
      [...body.matchAll(/\{\{\s*([a-z_]+)\s*\}\}/g)]
        .map((m) => m[1])
        .filter((k) => !known.has(k)),
    ),
  ];
}

/** Dokumento dalis — iš jų piešiama ir peržiūra programėlėje, ir PDF. */
export type DocLine = { kind: "h1" | "h2" | "p"; text: string };
export type DocSection =
  | { kind: "text"; lines: DocLine[] }
  | { kind: "signatures"; signers: { role: string; name: string }[] };

export interface DocumentModel {
  title: string;
  sections: DocSection[];
  footer: string;
}

/**
 * Šablonas → dokumento struktūra. Sintaksė: „# “ — pagrindinė antraštė,
 * „## “ — antraštė centre, tuščia eilutė — nauja pastraipa,
 * {{parasai}} — parašų vietos.
 */
export function buildDocument(
  title: string,
  body: string,
  ctx: DocumentContext,
): DocumentModel {
  const filled = fillPlaceholders(body, ctx);
  const sections: DocSection[] = [];
  for (const block of filled.split(/\n\s*\n/)) {
    const text = block.trim();
    if (!text) continue;
    if (text.includes(SIGNATURES)) {
      sections.push({
        kind: "signatures",
        signers: [
          {
            role: "Vadovas",
            name: ctx.trip.decidedBy ? getFullName(ctx.trip.decidedBy) : "",
          },
          { role: "Susipažinau", name: getFullName(ctx.trip.employee) },
        ],
      });
      continue;
    }
    sections.push({
      kind: "text",
      lines: text.split("\n").map((line): DocLine => {
        if (line.startsWith("## ")) return { kind: "h2", text: line.slice(3) };
        if (line.startsWith("# ")) return { kind: "h1", text: line.slice(2) };
        return { kind: "p", text: line };
      }),
    });
  }
  return {
    title,
    sections,
    footer: `Sugeneruota DKIVS · ${ctx.trip.regNumber}`,
  };
}

function sectionHtml(section: DocSection): string {
  if (section.kind === "signatures")
    return `<div class="sigs">${section.signers
      .map(
        (s) => `
    <div class="sig"><div class="line"></div>
      <div>${escape(s.role)}${s.name ? ` — ${escape(s.name)}` : ""}</div>
      <div class="hint">(parašas, data)</div>
    </div>`,
      )
      .join("")}</div>`;
  return section.lines
    .map((l) =>
      l.kind === "p"
        ? `<p>${escape(l.text)}</p>`
        : `<${l.kind}>${escape(l.text)}</${l.kind}>`,
    )
    .join("");
}

/** Dokumento struktūra → A4 HTML (PDF failui / spausdinimui). */
export function documentToHtml(doc: DocumentModel): string {
  return `<!doctype html>
<html lang="lt">
<head>
<meta charset="utf-8" />
<title>${escape(doc.title)}</title>
<style>
  @page { size: A4; margin: 22mm 20mm; }
  body { font-family: "Times New Roman", Georgia, serif; color: #0E1726; font-size: 12pt; line-height: 1.45; margin: 0; }
  h1 { font-size: 13pt; text-align: center; text-transform: uppercase; letter-spacing: 0.5px; margin: 0 0 18px; border-bottom: 1px solid #0E1726; padding-bottom: 6px; }
  h2 { font-size: 12pt; text-align: center; margin: 0; }
  p { margin: 0 0 4px; text-align: justify; }
  section { margin-bottom: 12px; }
  .sigs { display: flex; gap: 40px; margin-top: 48px; }
  .sig { flex: 1; font-size: 11pt; }
  .sig .line { border-bottom: 1px solid #0E1726; height: 34px; margin-bottom: 4px; }
  .sig .hint { color: #5A6577; font-size: 9pt; }
  footer { margin-top: 40px; color: #8C96A5; font-size: 8pt; text-align: center; }
</style>
</head>
<body>
  ${doc.sections.map((s) => `<section>${sectionHtml(s)}</section>`).join("\n  ")}
  <footer>${escape(doc.footer)}</footer>
</body>
</html>`;
}

/** Šablonas → A4 HTML (trumpinys). */
export const buildDocumentHtml = (
  title: string,
  body: string,
  ctx: DocumentContext,
) => documentToHtml(buildDocument(title, body, ctx));
