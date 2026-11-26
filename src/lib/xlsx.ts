import { strToU8, zipSync } from "fflate";

/**
 * Minimalus Excel (.xlsx) kūrimas be didelių bibliotekų. .xlsx — tai ZIP
 * archyvas su keliais XML failais (Office Open XML / SpreadsheetML).
 * Palaikoma: keli lapai, paryškinta antraštė su filtru, užšaldyta pirma
 * eilutė, stulpelių plotis, skaičių formatai (eurai, sveiki skaičiai).
 */

export type ColumnFormat = "text" | "money" | "int" | "percent";
/** Skaičius su kitokiu formatu nei stulpelio (pvz. kiekis eurų stulpelyje) */
export type FormattedNumber = { value: number; format: ColumnFormat };
export type CellValue = string | number | FormattedNumber | null;

export interface XlsxColumn {
  header: string;
  /** Plotis simboliais */
  width?: number;
  format?: ColumnFormat;
}

export interface XlsxSheet {
  /** Iki 31 simbolio, be []:*?/\ */
  name: string;
  columns: XlsxColumn[];
  rows: CellValue[][];
  /** Paskutinė eilutė paryškinama (pvz. „Iš viso“) */
  totalRow?: boolean;
}

// Stilių indeksai (cellXfs styles.xml)
const STYLE = {
  default: 0,
  header: 1,
  money: 2,
  int: 3,
  percent: 4,
  totalText: 5,
  totalMoney: 6,
} as const;

const escapeXml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    // XML neleidžia valdymo simbolių
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");

/** 0 → A, 25 → Z, 26 → AA */
function columnLetter(index: number): string {
  let n = index + 1;
  let s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function cellXml(
  ref: string,
  value: string | number | null,
  style: number,
): string {
  if (value === null || value === "") return `<c r="${ref}" s="${style}"/>`;
  if (typeof value === "number" && Number.isFinite(value))
    return `<c r="${ref}" s="${style}"><v>${value}</v></c>`;
  return `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(String(value))}</t></is></c>`;
}

function styleFor(format: ColumnFormat | undefined, total: boolean): number {
  if (total) return format === "money" ? STYLE.totalMoney : STYLE.totalText;
  if (format === "money") return STYLE.money;
  if (format === "int") return STYLE.int;
  if (format === "percent") return STYLE.percent;
  return STYLE.default;
}

function sheetXml(sheet: XlsxSheet): string {
  const lastCol = columnLetter(sheet.columns.length - 1);
  const lastRow = sheet.rows.length + 1;

  const header = `<row r="1">${sheet.columns
    .map((c, i) => cellXml(`${columnLetter(i)}1`, c.header, STYLE.header))
    .join("")}</row>`;

  const body = sheet.rows
    .map((row, r) => {
      const rowNo = r + 2;
      const isTotal = !!sheet.totalRow && r === sheet.rows.length - 1;
      return `<row r="${rowNo}">${row
        .map((value, c) => {
          const ref = `${columnLetter(c)}${rowNo}`;
          if (value !== null && typeof value === "object")
            return cellXml(ref, value.value, styleFor(value.format, isTotal));
          return cellXml(
            ref,
            value,
            styleFor(sheet.columns[c]?.format, isTotal),
          );
        })
        .join("")}</row>`;
    })
    .join("");

  const cols = sheet.columns
    .map(
      (c, i) =>
        `<col min="${i + 1}" max="${i + 1}" width="${c.width ?? 14}" customWidth="1"/>`,
    )
    .join("");

  // Filtras tik duomenų eilutėms (be „Iš viso“)
  const filterRows = sheet.totalRow ? lastRow - 1 : lastRow;

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<cols>${cols}</cols>
<sheetData>${header}${body}</sheetData>
${sheet.rows.length > 0 ? `<autoFilter ref="A1:${lastCol}${filterRows}"/>` : ""}
</worksheet>`;
}

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00\\ &quot;€&quot;"/></numFmts>
<fonts count="2">
<font><sz val="11"/><name val="Calibri"/></font>
<font><b/><sz val="11"/><name val="Calibri"/></font>
</fonts>
<fills count="3">
<fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFEAF0F7"/><bgColor indexed="64"/></patternFill></fill>
</fills>
<borders count="2">
<border><left/><right/><top/><bottom/><diagonal/></border>
<border><left/><right/><top style="thin"><color rgb="FF0D2B4E"/></top><bottom/><diagonal/></border>
</borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="7">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="1" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="9" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/>
<xf numFmtId="164" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyNumberFormat="1"/>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

/** Excel darbaknygė kaip baitai (.xlsx). */
export function buildXlsx(sheets: XlsxSheet[]): Uint8Array {
  const sheetEntries = sheets.map((_, i) => i + 1);

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
${sheetEntries.map((n) => `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("\n")}
</Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets>${sheets
    .map(
      (s, i) =>
        `<sheet name="${escapeXml(s.name.replace(/[[\]:*?/\\]/g, " ").slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`,
    )
    .join("")}</sheets>
</workbook>`;

  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${sheetEntries.map((n) => `<Relationship Id="rId${n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${n}.xml"/>`).join("\n")}
<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const files: Record<string, Uint8Array> = {
    "[Content_Types].xml": strToU8(contentTypes),
    "_rels/.rels": strToU8(rootRels),
    "xl/workbook.xml": strToU8(workbook),
    "xl/_rels/workbook.xml.rels": strToU8(workbookRels),
    "xl/styles.xml": strToU8(STYLES_XML),
  };
  sheets.forEach((sheet, i) => {
    files[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(sheetXml(sheet));
  });

  return zipSync(files);
}

export const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
