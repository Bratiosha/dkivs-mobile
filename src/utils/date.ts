const pad = (n: number) => String(n).padStart(2, "0");

/** Date → YYYY-MM-DD (vietos laiku). */
export const toIsoDate = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** YYYY-MM-DD → Date vietos laiku (vidurdienis, kad laiko juosta nepastumtų dienos). */
export const fromIsoDate = (value: string) => {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
};

/** Šiandienos data YYYY-MM-DD (vietos laiku). */
export const todayIso = () => toIsoDate(new Date());

/** Ar eilutė yra tikra data YYYY-MM-DD formatu (pvz. ne 2026-02-31). */
export const isIsoDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
};

/** Dienų skaičius imtinai: 2026-11-15 – 2026-11-15 → 1. */
export const daysBetween = (start: string, end: string) =>
  Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000) + 1;

const MONTHS_SHORT = [
  "SAU",
  "VAS",
  "KOV",
  "BAL",
  "GEG",
  "BIR",
  "LIE",
  "RGP",
  "RGS",
  "SPA",
  "LAP",
  "GRU",
];

export const MONTH_NAMES = [
  "Sausis",
  "Vasaris",
  "Kovas",
  "Balandis",
  "Gegužė",
  "Birželis",
  "Liepa",
  "Rugpjūtis",
  "Rugsėjis",
  "Spalis",
  "Lapkritis",
  "Gruodis",
];

/** Savaitė Lietuvoje prasideda pirmadieniu. */
export const WEEKDAYS_SHORT = ["Pr", "An", "Tr", "Kt", "Pn", "Št", "Sk"];

/**
 * Mėnesio kalendoriaus langeliai (savaitė nuo pirmadienio): YYYY-MM-DD
 * arba null tuščiam langeliui prieš pirmą dieną.
 */
export function monthGrid(year: number, month: number): (string | null)[] {
  const pad = (n: number) => String(n).padStart(2, "0");
  // getDay(): 0 — sekmadienis; paverčiame į 0 — pirmadienis
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  return [
    ...Array<null>(offset).fill(null),
    ...Array.from(
      { length: days },
      (_, i) => `${year}-${pad(month + 1)}-${pad(i + 1)}`,
    ),
  ];
}

/** 2026-11-15 → „15 LAP 2026“. */
export const formatTicketDate = (iso: string) =>
  `${formatDayMonth(iso)} ${iso.slice(0, 4)}`;

/** 2026-11-15 → „15 LAP“ (kaip bilietuose). */
export const formatDayMonth = (iso: string) => {
  const [, m, d] = iso.split("-").map(Number);
  return `${String(d).padStart(2, "0")} ${MONTHS_SHORT[m - 1] ?? ""}`;
};

/** „2026-11-15 – 2026-11-18“; vienos dienos — tik viena data. */
export const formatDateRange = (start: string, end: string) =>
  start === end ? start : `${start} – ${end}`;
