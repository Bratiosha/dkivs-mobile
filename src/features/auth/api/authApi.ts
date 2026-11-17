import { AppError, toAppError } from "@/lib/errors";
import { unregisterPushNotifications } from "@/lib/pushNotifications";
import { supabase } from "@/lib/supabase";
import type { Department, Organization, Session, User } from "@/types/domain";

import type { LoginInput } from "../types";

/**
 * Autentifikacijos API per Supabase.
 * Schema ir DB funkcijos: supabase/migrations/.
 */

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const EMPLOYEE_SELECT = `
  id, organization_id, department_id, first_name, last_name, email, position, role, status,
  must_change_password,
  organization:organizations (id, name, code),
  department:departments (id, organization_id, name)
`;

/** Užkrauna prisijungusio naudotojo darbuotojo įrašą su įmone ir padaliniu. */
async function loadSession(authUserId: string): Promise<Session> {
  const { data, error } = await supabase
    .from("employees")
    .select(EMPLOYEE_SELECT)
    .eq("auth_user_id", authUserId)
    .maybeSingle();
  if (error) throw toAppError(error);

  // Auth paskyra be darbuotojo įrašo arba užblokuotas darbuotojas
  if (!data || data.status !== "active") {
    await supabase.auth.signOut().catch(() => undefined);
    throw new AppError(data ? "ACCOUNT_DISABLED" : "ACCOUNT_NOT_ACTIVATED");
  }

  // Užklausa per FK grąžina vieną įrašą, bet be sugeneruotų tipų TS to nežino
  const org = data.organization as unknown as {
    id: string;
    name: string;
    code: string;
  } | null;
  const dep = data.department as unknown as {
    id: string;
    organization_id: string;
    name: string;
  } | null;
  if (!org || !dep) throw new AppError("UNKNOWN");

  const user: User = {
    id: data.id,
    organizationId: data.organization_id,
    departmentId: data.department_id,
    firstName: data.first_name,
    lastName: data.last_name,
    email: data.email,
    position: data.position,
    role: data.role,
    status: data.status,
    mustChangePassword: data.must_change_password,
  };
  const organization: Organization = org;
  const department: Department = {
    id: dep.id,
    organizationId: dep.organization_id,
    name: dep.name,
  };
  return { user, organization, department };
}

export const authApi = {
  async login({ email, password }: LoginInput): Promise<Session> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizeEmail(email),
      password,
    });
    if (error) throw toAppError(error);
    return loadSession(data.user.id);
  },

  /**
   * Pakeičia slaptažodį. DB trigeris nuima must_change_password žymą,
   * todėl grąžinama atnaujinta sesija. Jei nurodytas currentPassword,
   * jis pirmiausia patikrinamas (keičiant profilyje).
   */
  async changePassword(
    password: string,
    currentPassword?: string,
  ): Promise<Session> {
    if (currentPassword !== undefined) {
      const { data: auth } = await supabase.auth.getUser();
      const email = auth.user?.email;
      if (!email) throw new AppError("SESSION_EXPIRED");
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password: currentPassword,
      });
      if (error?.code === "invalid_credentials")
        throw new AppError("WRONG_CURRENT_PASSWORD");
      if (error) throw toAppError(error);
    }

    const { data, error } = await supabase.auth.updateUser({ password });
    if (error) throw toAppError(error);
    return loadSession(data.user.id);
  },

  /** Atkuria išsaugotą sesiją paleidus programėlę. */
  async restoreSession(): Promise<Session | null> {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return null;
    return loadSession(data.session.user.id);
  },

  /** Kviečia callback, kai Supabase sesija baigiasi (pvz. nepavyko atnaujinti tokeno). */
  onSignedOut(callback: () => void): () => void {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") callback();
    });
    return () => data.subscription.unsubscribe();
  },

  async logout(): Promise<void> {
    // Kol dar prisijungę — kitaip DB nebeleistų ištrinti įrenginio
    await unregisterPushNotifications();
    await supabase.auth.signOut();
  },
};
