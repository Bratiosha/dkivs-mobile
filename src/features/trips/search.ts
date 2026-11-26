import type { TripRequest, TripStatus } from "@/types/domain";
import { todayIso } from "@/utils/date";
import { getFullName } from "@/utils/user";

/** Laiko filtras pagal kelionės datas. */
export type TripTimeFilter = "all" | "upcoming" | "ongoing" | "past";

export interface TripSearch {
  query: string;
  /** null — visos būsenos */
  status: TripStatus | null;
  time: TripTimeFilter;
}

export const EMPTY_SEARCH: TripSearch = {
  query: "",
  status: null,
  time: "all",
};

const LT: Record<string, string> = {
  ą: "a",
  č: "c",
  ę: "e",
  ė: "e",
  į: "i",
  š: "s",
  ų: "u",
  ū: "u",
  ž: "z",
};

/** Mažosios raidės be lietuviškų diakritikų: „Šiauliai“ ~ „siauliai“. */
export const normalize = (s: string) =>
  s.toLocaleLowerCase("lt").replace(/[ąčęėįšųūž]/g, (c) => LT[c] ?? c);

const haystack = (t: TripRequest) =>
  normalize(
    [
      t.regNumber,
      t.destination,
      t.country,
      t.purpose,
      t.hostOrganization,
      t.departmentName,
      getFullName(t.employee),
    ].join(" "),
  );

const matchesTime = (t: TripRequest, time: TripTimeFilter, today: string) => {
  if (time === "upcoming") return t.startDate > today;
  if (time === "ongoing") return t.startDate <= today && t.endDate >= today;
  if (time === "past") return t.endDate < today;
  return true;
};

/**
 * Paieška (F-14): kiekvienas užklausos žodis turi rastis numeryje, vietoje,
 * tiksle, organizacijoje, padalinyje ar darbuotojo varde.
 */
export function filterTrips(trips: TripRequest[], search: TripSearch) {
  const words = normalize(search.query).split(/\s+/).filter(Boolean);
  const today = todayIso();
  return trips.filter((t) => {
    if (search.status && t.status !== search.status) return false;
    if (!matchesTime(t, search.time, today)) return false;
    if (words.length === 0) return true;
    const text = haystack(t);
    return words.every((w) => text.includes(w));
  });
}

export const isSearchActive = (s: TripSearch) =>
  s.query.trim() !== "" || s.status !== null || s.time !== "all";
