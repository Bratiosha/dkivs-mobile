import { z } from "zod";

import { isIsoDate, todayIso } from "@/utils/date";

const isoDate = z
  .string()
  .min(1, { error: "Pasirinkite datą" })
  .refine(isIsoDate, { error: "Neteisinga data" });

// Pinigų laukai tekstiniai; paverčiami skaičiumi pateikiant (parseMoney)
const money = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d+([.,]\d{1,2})?$/.test(v), {
    error: "Įveskite sumą, pvz. 250 arba 250,50",
  });

export const parseMoney = (value: string) =>
  value === "" ? null : Number(value.replace(",", "."));

export const DESCRIPTION_MIN_LENGTH = 50;

export const tripRequestSchema = z
  .object({
    destination: z.string().trim().min(1, { error: "Įveskite miestą" }),
    country: z.string().trim().min(1, { error: "Įveskite šalį" }),
    purpose: z.string().trim().min(1, { error: "Įveskite tikslą" }).max(120, {
      error: "Trumpai — iki 120 simbolių. Plačiau aprašykite žemiau.",
    }),
    description: z
      .string()
      .trim()
      .min(DESCRIPTION_MIN_LENGTH, {
        error: `Aprašykite plačiau — bent ${DESCRIPTION_MIN_LENGTH} simbolių`,
      }),
    hostOrganization: z.string().trim(),
    expectedResults: z.string().trim(),
    startDate: isoDate.refine((d) => d >= todayIso(), {
      error: "Data negali būti praeityje",
    }),
    endDate: isoDate,
    transports: z
      .array(
        z.enum([
          "own_car",
          "company_car",
          "plane",
          "public_transport",
          "other",
        ]),
      )
      .min(1, { error: "Pasirinkite bent vieną transporto būdą" }),
    transportOther: z.string().trim().max(100, { error: "Per ilgas" }),
    accommodationNeeded: z.boolean(),
    advanceNeeded: z.boolean(),
    substitute: z.string().trim(),
    costTransport: money,
    costAccommodation: money,
    costOther: money,
    notes: z.string().trim(),
  })
  .refine((data) => data.endDate >= data.startDate, {
    error: "Pabaiga negali būti ankstesnė už pradžią",
    path: ["endDate"],
  })
  .refine(
    (data) =>
      !data.transports.includes("other") || data.transportOther.length > 0,
    { error: "Įrašykite, koks tai transportas", path: ["transportOther"] },
  );

export type TripRequestFormValues = z.infer<typeof tripRequestSchema>;

export const expenseSchema = z
  .object({
    category: z.enum(
      [
        "transport",
        "fuel",
        "parking",
        "tolls",
        "accommodation",
        "meals",
        "event_fee",
        "visa_insurance",
        "other",
      ],
      { error: "Pasirinkite kategoriją" },
    ),
    categoryOther: z.string().trim().max(60, { error: "Per ilgas" }),
    amount: z
      .string()
      .trim()
      .min(1, { error: "Įveskite sumą" })
      .refine((v) => /^\d+([.,]\d{1,2})?$/.test(v) && parseMoney(v)! > 0, {
        error: "Įveskite sumą, pvz. 25 arba 25,90",
      }),
    spentOn: isoDate,
    currency: z.string().regex(/^[A-Z]{3}$/),
    /** 1 EUR = rate valiutos; eurams nenaudojamas */
    rate: z.string().trim(),
    // Buhalteriui turi būti aišku, už ką mokėta
    description: z
      .string()
      .trim()
      .min(3, { error: "Parašykite, už ką mokėjote" }),
  })
  .refine(
    (v) => {
      if (v.currency === "EUR") return true;
      const rate = Number(v.rate.replace(",", "."));
      return Number.isFinite(rate) && rate > 0;
    },
    { error: "Įveskite kursą: kiek valiutos už 1 €", path: ["rate"] },
  )
  .refine((v) => v.category !== "other" || v.categoryOther.length > 0, {
    error: "Įrašykite, kokia tai išlaida",
    path: ["categoryOther"],
  });

export type ExpenseFormValues = z.infer<typeof expenseSchema>;
