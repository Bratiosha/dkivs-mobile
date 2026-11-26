import { useEffect, useState } from "react";

import {
  approvalRouteApi,
  DEFAULT_ROUTE,
  type ApprovalRoute,
} from "../api/approvalRouteApi";

/** Įmonės tvirtinimo maršrutas; kol neįkeltas — vienas žingsnis. */
export function useApprovalRoute(organizationId: string) {
  const [route, setRoute] = useState<ApprovalRoute>(DEFAULT_ROUTE);
  useEffect(() => {
    approvalRouteApi
      .get(organizationId)
      .then(setRoute)
      .catch(() => undefined);
  }, [organizationId]);
  return route;
}
