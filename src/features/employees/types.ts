import type { Role, User, UserStatus } from "@/types/domain";

/** Atitinka supabase/functions/create-employee įvestį. */
export interface CreateEmployeeInput {
  firstName: string;
  lastName: string;
  email: string;
  position: string;
  role: Role;
  departmentId: string;
}

/** create-employee ir reset-employee-password atsakymas. */
export interface CreatedEmployee {
  employeeId: string;
  email: string;
  /** Rodomas vieną kartą — vadovas perduoda jį darbuotojui. */
  tempPassword: string;
}

/** Darbuotojas sąraše ir peržiūroje. */
export interface Employee extends User {
  departmentName: string;
}

/** Ką admin gali keisti (public.update_employee). */
export interface UpdateEmployeeInput {
  role: Role;
  departmentId: string;
  status: Exclude<UserStatus, "invited">;
}
