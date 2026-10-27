import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, { error: "Įveskite el. paštą" })
    .pipe(z.email({ error: "Neteisingas el. pašto formatas" })),
  password: z.string().min(1, { error: "Įveskite slaptažodį" }),
});

const newPasswordFields = z.object({
  currentPassword: z.string(),
  password: z
    .string()
    .min(8, { error: "Bent 8 simboliai" })
    .regex(/[A-Z]/, { error: "Bent viena didžioji raidė" })
    .regex(/[0-9]/, { error: "Bent vienas skaitmuo" }),
  confirmPassword: z.string(),
});

const passwordsMatch = (data: { password: string; confirmPassword: string }) =>
  data.password === data.confirmPassword;
const mismatch = {
  error: "Slaptažodžiai nesutampa",
  path: ["confirmPassword"],
};

/** Po prisijungimo su laikinu slaptažodžiu — dabartinio nereikia. */
export const setPasswordSchema = newPasswordFields.refine(
  passwordsMatch,
  mismatch,
);

/** Profilyje — reikia įvesti dabartinį slaptažodį. */
export const changePasswordSchema = newPasswordFields
  .extend({
    currentPassword: z
      .string()
      .min(1, { error: "Įveskite dabartinį slaptažodį" }),
  })
  .refine(passwordsMatch, mismatch);

export type LoginFormValues = z.infer<typeof loginSchema>;
export type SetPasswordFormValues = z.infer<typeof setPasswordSchema>;
