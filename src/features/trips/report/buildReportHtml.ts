import {
  EXPENSE_CATEGORY_LABELS,
  REPORT_STATUS_LABELS,
  formatTransports,
} from "@/constants/trips";
import type { Organization, TripExpense, TripRequest } from "@/types/domain";
import { daysBetween, formatDateRange, todayIso } from "@/utils/date";
import { getFullName } from "@/utils/user";

import { formatDateTime, formatMoney } from "../format";
import type { PerDiem } from "../perDiem";
import { isPdf } from "@/utils/files";
import { balanceLabel, calculateSettlement } from "../settlement";

const escape = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const row = (label: string, value: string) =>
  value ? `<tr><th>${escape(label)}</th><td>${escape(value)}</td></tr>` : "";

/**
 * Avansinė apyskaita (komandiruotės išlaidų ataskaita) HTML formatu,
 * paruošta spausdinti A4 / išsaugoti PDF.
 *
 * receipts — kvitų nuotraukos kaip data: URI (pagal išlaidos id).
 */
export function buildReportHtml({
  trip,
  expenses,
  perDiem,
  organization,
  receipts,
}: {
  trip: TripRequest;
  expenses: TripExpense[];
  perDiem: PerDiem | null;
  organization: Organization;
  receipts: Map<string, string>;
}): string {
  const expensesTotal = expenses.reduce((sum, e) => sum + e.amount, 0);
  const settlement = calculateSettlement(
    expensesTotal,
    perDiem?.amount ?? 0,
    trip.advanceAmount,
  );
  const total = settlement.total;
  const withReceipt = expenses.filter((e) => receipts.has(e.id));
  // Priedo numeris kiekvienam kvitui
  const annexNo = new Map(withReceipt.map((e, i) => [e.id, i + 1]));

  const expenseRows = expenses
    .map(
      (e, i) => `
        <tr>
          <td class="num">${i + 1}</td>
          <td>${escape(e.spentOn)}</td>
          <td>${escape(EXPENSE_CATEGORY_LABELS[e.category])}</td>
          <td>${escape(e.description)}${e.currency !== "EUR" && e.amountOriginal !== null ? `<br /><small>${e.amountOriginal.toFixed(2).replace(".", ",")} ${escape(e.currency)}, kursas 1 EUR = ${String(e.exchangeRate).replace(".", ",")} ${escape(e.currency)}</small>` : ""}</td>
          <td>${annexNo.has(e.id) ? `Priedas Nr. ${annexNo.get(e.id)}` : e.receiptPath ? (isPdf(e.receiptPath) ? "PDF (pridedamas atskirai)" : "Nepavyko įkelti") : "Nėra"}</td>
          <td class="money">${formatMoney(e.amount)}</td>
        </tr>`,
    )
    .join("");

  const receiptPages = withReceipt
    .map(
      (e) => `
        <section class="annex">
          <h2>Priedas Nr. ${annexNo.get(e.id)}</h2>
          <p>${escape(EXPENSE_CATEGORY_LABELS[e.category])} · ${escape(e.spentOn)} · <strong>${formatMoney(e.amount)}</strong>${e.description ? ` · ${escape(e.description)}` : ""}</p>
          <img src="${receipts.get(e.id)}" alt="Kvitas" />
        </section>`,
    )
    .join("");

  return `<!doctype html>
<html lang="lt">
<head>
<meta charset="utf-8" />
<title>Avansinė apyskaita</title>
<style>
  @page { size: A4; margin: 16mm 14mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, "Segoe UI", Roboto, Arial, sans-serif; color: #0E1726; font-size: 11pt; margin: 0; }
  header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #0D2B4E; padding-bottom: 8px; margin-bottom: 14px; }
  h1 { font-size: 17pt; margin: 0; letter-spacing: 0.5px; }
  .subtitle { color: #5A6577; margin-top: 2px; }
  .org { text-align: right; font-size: 10pt; color: #334155; }
  h2 { font-size: 12pt; margin: 18px 0 6px; color: #081E38; }
  table { width: 100%; border-collapse: collapse; }
  .info th { text-align: left; width: 34%; color: #5A6577; font-weight: normal; padding: 3px 8px 3px 0; vertical-align: top; }
  .info td { padding: 3px 0; }
  .expenses th, .expenses td { border: 1px solid #CBD5E1; padding: 5px 6px; font-size: 10pt; vertical-align: top; }
  .expenses th { background: #EAF0F7; text-align: left; }
  .num { width: 28px; text-align: center; }
  .money { text-align: right; white-space: nowrap; }
  .totals { margin-top: 10px; margin-left: auto; width: 60%; }
  .totals td { padding: 4px 6px; }
  .totals tr.grand td { border-top: 2px solid #0E1726; font-weight: bold; font-size: 12pt; }
  .note { color: #5A6577; font-size: 9pt; margin-top: 6px; }
  .signatures { display: flex; gap: 24px; margin-top: 36px; }
  .signature { flex: 1; font-size: 9.5pt; color: #334155; }
  .signature .line { border-bottom: 1px solid #0E1726; height: 28px; margin-bottom: 4px; }
  .annex { page-break-before: always; }
  .annex img { display: block; max-width: 100%; max-height: 225mm; margin: 10px auto 0; object-fit: contain; }
</style>
</head>
<body>
  <header>
    <div>
      <h1>AVANSINĖ APYSKAITA</h1>
      <div class="subtitle">Komandiruotės išlaidų ataskaita · Nr. ${escape(trip.regNumber)}</div>
    </div>
    <div class="org">
      <strong>${escape(organization.name)}</strong><br />
      Sudaryta ${todayIso()}
    </div>
  </header>

  <h2>Darbuotojas ir komandiruotė</h2>
  <table class="info">
    ${row("Registracijos Nr.", trip.regNumber)}
    ${row("Darbuotojas", getFullName(trip.employee))}
    ${row("Pareigos", trip.employee.position)}
    ${row("Padalinys", trip.departmentName)}
    ${row("Komandiruotės vieta", `${trip.destination}, ${trip.country}`)}
    ${row("Laikotarpis", `${formatDateRange(trip.startDate, trip.endDate)} (${daysBetween(trip.startDate, trip.endDate)} d.)`)}
    ${row("Tikslas", trip.purpose)}
    ${row("Transportas", formatTransports(trip.transports, trip.transportOther))}
    ${row("Patvirtino", trip.decidedBy ? `${getFullName(trip.decidedBy)}${trip.decidedAt ? `, ${formatDateTime(trip.decidedAt)}` : ""}` : "")}
    ${row("Ataskaitos būsena", REPORT_STATUS_LABELS[trip.reportStatus])}
    ${row("Pateikta", trip.reportSubmittedAt ? formatDateTime(trip.reportSubmittedAt) : "")}
    ${row("Avansas", trip.advanceNeeded ? "Prašyta" : "Neprašyta")}
  </table>

  <h2>Faktinės išlaidos</h2>
  <table class="expenses">
    <thead>
      <tr><th class="num">Nr.</th><th>Data</th><th>Kategorija</th><th>Aprašymas</th><th>Kvitas</th><th class="money">Suma</th></tr>
    </thead>
    <tbody>${expenseRows}</tbody>
  </table>

  <table class="totals">
    <tr><td>Išlaidos pagal dokumentus</td><td class="money">${formatMoney(expensesTotal)}</td></tr>
    ${
      perDiem
        ? `<tr><td>Dienpinigiai (${perDiem.days} d. × ${formatMoney(perDiem.rate)})</td><td class="money">${formatMoney(perDiem.amount)}</td></tr>`
        : ""
    }
    <tr class="grand"><td>Iš viso atlyginti</td><td class="money">${formatMoney(total)}</td></tr>
    <tr><td>Gautas avansas</td><td class="money">${settlement.advance > 0 ? `− ${formatMoney(settlement.advance)}` : formatMoney(0)}</td></tr>
    <tr class="grand"><td>${balanceLabel(settlement.balance)}</td><td class="money">${formatMoney(Math.abs(settlement.balance))}</td></tr>
  </table>
  <p class="note">
    Dienpinigiai apskaičiuoti pagal maksimalius dydžius (LR Vyriausybės 2004-04-29 nutarimas Nr. 526).
    ${perDiem && !perDiem.locked ? "Ataskaita dar nepateikta — dienpinigiai preliminarūs." : ""}
  </p>

  <div class="signatures">
    <div class="signature"><div class="line"></div>Darbuotojas</div>
    <div class="signature"><div class="line"></div>Buhalteris</div>
    <div class="signature"><div class="line"></div>Vadovas</div>
  </div>

  ${receiptPages}
</body>
</html>`;
}
