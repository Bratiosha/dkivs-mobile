import type { Role, TripRequest } from "@/types/domain";

import type { ApprovalRoute } from "./api/approvalRouteApi";

/** Ar naudotojas gali spręsti dabartiniame žingsnyje (tikrina ir DB). */
export function canDecideTrip(
  trip: Pick<
    TripRequest,
    "status" | "employee" | "departmentId" | "firstApprovedBy"
  >,
  user: { id: string; role: Role; departmentId: string },
  route: ApprovalRoute,
): boolean {
  if (trip.status !== "pending" || trip.employee.id === user.id) return false;
  if (!trip.firstApprovedBy)
    return (
      (user.role === "manager" && user.departmentId === trip.departmentId) ||
      user.role === "admin"
    );
  return (
    trip.firstApprovedBy.id !== user.id &&
    (user.role === "admin" || user.role === route.secondApproverRole)
  );
}

/** Ar patvirtinus šiame žingsnyje dar reikės antro patvirtinimo. */
export function needsSecondStep(
  trip: Pick<TripRequest, "estimatedCost" | "firstApprovedBy">,
  role: Role,
  route: ApprovalRoute,
): boolean {
  return (
    !trip.firstApprovedBy &&
    route.threshold !== null &&
    (trip.estimatedCost ?? 0) >= route.threshold &&
    role !== "admin" &&
    role !== route.secondApproverRole
  );
}
