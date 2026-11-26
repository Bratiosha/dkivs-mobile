import type { AuthError, PostgrestError } from "@supabase/supabase-js";

export type AppErrorCode =
  | "INVALID_CREDENTIALS"
  | "ACCOUNT_NOT_ACTIVATED"
  | "ACCOUNT_DISABLED"
  | "SESSION_EXPIRED"
  | "SAME_PASSWORD"
  | "WRONG_CURRENT_PASSWORD"
  | "WEAK_PASSWORD"
  | "FORBIDDEN"
  | "EMAIL_TAKEN"
  | "INVALID_INPUT"
  | "NOT_FOUND"
  | "ALREADY_DECIDED"
  | "COMMENT_REQUIRED"
  | "TRIP_NOT_APPROVED"
  | "REPORT_LOCKED"
  | "PDF_UNAVAILABLE"
  | "EXPORT_UNAVAILABLE"
  | "INVALID_STATE"
  | "UPLOAD_FAILED"
  | "DEPARTMENT_EXISTS"
  | "FILE_TOO_LARGE"
  | "FILE_PICKER_UNAVAILABLE"
  | "RETENTION_NOT_EXPIRED"
  | "FILE_TYPE_NOT_ALLOWED"
  | "DEPARTMENT_NOT_EMPTY"
  | "UNKNOWN";

const messages: Record<AppErrorCode, string> = {
  INVALID_CREDENTIALS: "Neteisingas el. paštas arba slaptažodis.",
  ACCOUNT_NOT_ACTIVATED:
    "Paskyra nesusieta su darbuotoju. Kreipkitės į savo vadovą arba administratorių.",
  ACCOUNT_DISABLED:
    "Paskyra užblokuota. Kreipkitės į savo įmonės administratorių.",
  SESSION_EXPIRED: "Sesija baigėsi. Prisijunkite iš naujo.",
  SAME_PASSWORD: "Naujas slaptažodis turi skirtis nuo dabartinio.",
  WRONG_CURRENT_PASSWORD: "Neteisingas dabartinis slaptažodis.",
  WEAK_PASSWORD: "Slaptažodis per silpnas. Pasirinkite sudėtingesnį.",
  FORBIDDEN: "Neturite teisės atlikti šio veiksmo.",
  EMAIL_TAKEN: "Darbuotojas su tokiu el. paštu jau yra.",
  INVALID_INPUT: "Patikrinkite įvestus duomenis.",
  NOT_FOUND: "Įrašas nerastas arba neturite teisės jo matyti.",
  ALREADY_DECIDED:
    "Dėl šio prašymo jau priimtas sprendimas. Atnaujinkite sąrašą.",
  COMMENT_REQUIRED: "Atmetant prašymą būtina nurodyti priežastį.",
  REPORT_LOCKED:
    "Ataskaita jau pateikta — išlaidų keisti nebegalima. Jei reikia pataisyti, paprašykite buhalterio ją grąžinti.",
  INVALID_STATE: "Būsena jau pasikeitė. Atnaujinkite ekraną.",
  EXPORT_UNAVAILABLE:
    "Eksportas telefone veikia tik naujausiame programėlės build'e. Naršyklėje jis veikia jau dabar.",
  PDF_UNAVAILABLE:
    "Nepavyko sukurti PDF. Telefone tam reikia naujausio programėlės build'o; naršyklėje — leiskite iššokančius langus.",
  TRIP_NOT_APPROVED:
    "Išlaidas galima pridėti tik prie patvirtintos komandiruotės.",
  UPLOAD_FAILED:
    "Nepavyko įkelti kvito nuotraukos. Patikrinkite ryšį ir bandykite dar kartą.",
  DEPARTMENT_EXISTS: "Padalinys tokiu pavadinimu jau yra.",
  FILE_TOO_LARGE: "Failas per didelis — daugiausia 20 MB.",
  FILE_PICKER_UNAVAILABLE:
    "Failų pasirinkimas telefone veikia tik naujame programėlės build'e. Kol kas kvitą nufotografuokite; naršyklėje failus įkelti galima jau dabar.",
  RETENTION_NOT_EXPIRED:
    "Saugojimo terminas dar nesuėjo — sunaikinti negalima.",
  FILE_TYPE_NOT_ALLOWED:
    "Toks failo tipas nepriimamas. Galima: PDF, nuotraukos, Word, Excel, tekstas.",
  DEPARTMENT_NOT_EMPTY:
    "Padalinio pašalinti negalima — jame yra darbuotojų arba komandiruočių. Pirmiausia perkelkite darbuotojus.",
  UNKNOWN: "Įvyko nenumatyta klaida. Bandykite dar kartą.",
};

export const isAppErrorCode = (value: unknown): value is AppErrorCode =>
  typeof value === "string" && value in messages;

/** Vieninga klaida, kurią meta API sluoksnis ir rodo UI. */
export class AppError extends Error {
  constructor(public readonly code: AppErrorCode) {
    super(messages[code]);
    this.name = "AppError";
  }
}

export const getErrorMessage = (error: unknown): string =>
  error instanceof AppError ? error.message : messages.UNKNOWN;

/**
 * Supabase klaida → AppError. DB funkcijos meta klaidas, kurių tekstas yra
 * AppErrorCode (pvz. FORBIDDEN); Auth klaidos atpažįstamos pagal kodą.
 */
export function toAppError(error: AuthError | PostgrestError): AppError {
  if (isAppErrorCode(error.message)) return new AppError(error.message);
  switch (error.code) {
    case "invalid_credentials":
      return new AppError("INVALID_CREDENTIALS");
    case "same_password":
      return new AppError("SAME_PASSWORD");
    case "weak_password":
      return new AppError("WEAK_PASSWORD");
    case "user_banned":
      return new AppError("ACCOUNT_DISABLED");
    case "session_not_found":
    case "session_expired":
    case "PGRST301":
      return new AppError("SESSION_EXPIRED");
    case "42501":
      return new AppError("FORBIDDEN");
    default:
      return new AppError("UNKNOWN");
  }
}
