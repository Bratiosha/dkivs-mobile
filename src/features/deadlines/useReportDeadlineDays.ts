import { useEffect, useState } from "react";

import { DEFAULT_REPORT_DEADLINE_DAYS, deadlinesApi } from "./api";

/** Įmonės ataskaitos pateikimo terminas dienomis. */
export function useReportDeadlineDays(organizationId: string) {
  const [days, setDays] = useState(DEFAULT_REPORT_DEADLINE_DAYS);
  useEffect(() => {
    deadlinesApi
      .getReportDeadlineDays(organizationId)
      .then(setDays)
      .catch(() => undefined);
  }, [organizationId]);
  return days;
}
