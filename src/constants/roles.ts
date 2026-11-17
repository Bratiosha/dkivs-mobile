import type { Role, UserStatus } from "@/types/domain";

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  invited: "Pakviestas",
  active: "Aktyvus",
  disabled: "Užblokuotas",
};

export const ROLE_LABELS: Record<Role, string> = {
  employee: "Darbuotojas",
  manager: "Vadovas",
  finance: "Buhalteris",
  admin: "Administratorius",
};

/** Rolės, kurios gali tvirtinti komandiruočių prašymus (SR-02). */
export const APPROVER_ROLES: Role[] = ["manager", "admin"];

/** Rolės, kurios mato kitų darbuotojų komandiruotes (tvirtina arba tikrina išlaidas). */
export const TRIP_REVIEWER_ROLES: Role[] = [...APPROVER_ROLES, "finance"];

/**
 * Rolės, kurios gali kurti darbuotojus. Vadovas — tik savo padalinyje ir tik
 * rolę „employee“ (tikrina supabase/functions/create-employee).
 */
export const EMPLOYEE_CREATOR_ROLES: Role[] = ["manager", "admin"];
