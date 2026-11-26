import { AppError, toAppError } from "@/lib/errors";
import { invokeFunction } from "@/lib/functions";
import { supabase } from "@/lib/supabase";
import type { Department } from "@/types/domain";

import type {
  CreatedEmployee,
  CreateEmployeeInput,
  Employee,
  UpdateEmployeeInput,
} from "../types";

const EMPLOYEE_SELECT = `
  id, organization_id, department_id, first_name, last_name, email, position,
  role, status, must_change_password,
  department:departments (name)
`;

// Be sugeneruotų Supabase tipų eilutė aprašoma ranka
interface EmployeeRow {
  id: string;
  organization_id: string;
  department_id: string;
  first_name: string;
  last_name: string;
  email: string;
  position: string;
  role: Employee["role"];
  status: Employee["status"];
  must_change_password: boolean;
  department: { name: string } | null;
}

const toEmployee = (row: EmployeeRow): Employee => ({
  id: row.id,
  organizationId: row.organization_id,
  departmentId: row.department_id,
  departmentName: row.department?.name ?? "",
  firstName: row.first_name,
  lastName: row.last_name,
  email: row.email,
  position: row.position,
  role: row.role,
  status: row.status,
  mustChangePassword: row.must_change_password,
});

export const employeesApi = {
  /** Savo įmonės padaliniai (RLS grąžina tik juos). */
  async listDepartments(): Promise<Department[]> {
    const { data, error } = await supabase
      .from("departments")
      .select("id, organization_id, name")
      .order("name");
    if (error) throw toAppError(error);
    return data.map((d) => ({
      id: d.id,
      organizationId: d.organization_id,
      name: d.name,
    }));
  },

  /** Naujas padalinys (tik admin). */
  async createDepartment(name: string): Promise<string> {
    const { data, error } = await supabase.rpc("create_department", {
      p_name: name,
    });
    if (error) throw toAppError(error);
    return data as string;
  },

  async renameDepartment(id: string, name: string): Promise<void> {
    const { error } = await supabase.rpc("rename_department", {
      p_id: id,
      p_name: name,
    });
    if (error) throw toAppError(error);
  },

  /** Tik tuščią — kitaip DEPARTMENT_NOT_EMPTY. */
  async deleteDepartment(id: string): Promise<void> {
    const { error } = await supabase.rpc("delete_department", { p_id: id });
    if (error) throw toAppError(error);
  },

  /**
   * Įmonės darbuotojai (RLS grąžina tik savo įmonės). Nurodžius
   * departmentId — tik to padalinio (vadovo sąrašui).
   */
  async list(departmentId?: string): Promise<Employee[]> {
    let query = supabase
      .from("employees")
      .select(EMPLOYEE_SELECT)
      .order("last_name")
      .order("first_name");
    if (departmentId) query = query.eq("department_id", departmentId);
    const { data, error } = await query;
    if (error) throw toAppError(error);
    return (data as unknown as EmployeeRow[]).map(toEmployee);
  },

  async get(id: string): Promise<Employee> {
    const { data, error } = await supabase
      .from("employees")
      .select(EMPLOYEE_SELECT)
      .eq("id", id)
      .maybeSingle();
    if (error) throw toAppError(error);
    if (!data) throw new AppError("NOT_FOUND");
    return toEmployee(data as unknown as EmployeeRow);
  },

  /**
   * Sukuria darbuotoją su laikinu slaptažodžiu per Edge Function
   * (supabase/functions/create-employee). Teises tikrina serveris.
   */
  create(input: CreateEmployeeInput): Promise<CreatedEmployee> {
    return invokeFunction("create-employee", input);
  },

  /** Admin keičia rolę, padalinį, būseną (DB funkcija update_employee). */
  async update(id: string, input: UpdateEmployeeInput): Promise<void> {
    const { error } = await supabase.rpc("update_employee", {
      p_id: id,
      p_role: input.role,
      p_department_id: input.departmentId,
      p_status: input.status,
    });
    if (error) throw toAppError(error);
  },

  /** Naujas laikinas slaptažodis (supabase/functions/reset-employee-password). */
  resetPassword(employeeId: string): Promise<CreatedEmployee> {
    return invokeFunction("reset-employee-password", { employeeId });
  },
};
