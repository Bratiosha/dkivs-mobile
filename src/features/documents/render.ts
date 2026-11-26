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

function signaturesHtml(ctx: DocumentContext) {
  const approver = ctx.trip.decidedBy ? getFullName(ctx.trip.decidedBy) : "";
  const employee = getFullName(ctx.trip.employee);
  const block = (role: string, name: string) => `
    <div class="sig"><div class="line"></div>
      <div>${escape(role)}${name ? ` — ${escape(name)}` : ""}</div>
      <div class="hint">(parašas, data)</div>
    </div>`;
  return `<div class="sigs">${block("Vadovas", approver)}${block("Susipažinau", employee)}</div>`;
}

/**
 * Šablonas → A4 HTML (spausdinti / PDF). Sintaksė: „# “ — pagrindinė
 * antraštė, „## “ — antraštė centre, tuščia eilutė — nauja pastraipa.
 */
export function buildDocumentHtml(
  title: string,
  body: string,
  ctx: DocumentContext,
): string {
  const filled = fillPlaceholders(body, ctx);
  const blocks = filled.split(/\n\s*\n/).map((block) => {
    const text = block.trim();
    if (!text) return "";
    if (text.includes(SIGNATURES)) return signaturesHtml(ctx);
    return text
      .split("\n")
      .map((line) => {
        if (line.startsWith("## ")) return `<h2>${escape(line.slice(3))}</h2>`;
        if (line.startsWith("# ")) return `<h1>${escape(line.slice(2))}</h1>`;
        return `<p>${escape(line)}</p>`;
      })
      .join("");
  });

  return `<!doctype html>
<html lang="lt">
<head>
<meta charset="utf-8" />
<title>${escape(title)}</title>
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
  ${blocks.map((b) => (b ? `<section>${b}</section>` : "")).join("\n  ")}
  <footer>Sugeneruota DKIVS · ${escape(ctx.trip.regNumber)}</footer>
</body>
</html>`;
}
