import { z } from "zod";

export const createEmployeeSchema = z.object({
  firstName: z.string().trim().min(1, { error: "Įveskite vardą" }),
  lastName: z.string().trim().min(1, { error: "Įveskite pavardę" }),
  email: z
    .string()
    .trim()
    .min(1, { error: "Įveskite el. paštą" })
    .pipe(z.email({ error: "Neteisingas el. pašto formatas" })),
  position: z.string().trim(),
  role: z.enum(["employee", "manager", "finance", "admin"]),
  departmentId: z.string().min(1, { error: "Pasirinkite padalinį" }),
});

export type CreateEmployeeFormValues = z.infer<typeof createEmployeeSchema>;

export const editEmployeeSchema = z.object({
  role: z.enum(["employee", "manager", "finance", "admin"]),
  departmentId: z.string().min(1, { error: "Pasirinkite padalinį" }),
  status: z.enum(["active", "disabled"]),
});

export type EditEmployeeFormValues = z.infer<typeof editEmployeeSchema>;
