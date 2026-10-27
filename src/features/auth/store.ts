import { create } from "zustand";

import type { Session } from "@/types/domain";

import { authApi } from "./api/authApi";
import type { LoginInput } from "./types";

type AuthStatus = "restoring" | "signedOut" | "signedIn";

interface AuthState {
  status: AuthStatus;
  session: Session | null;
  restore: () => Promise<void>;
  login: (input: LoginInput) => Promise<void>;
  changePassword: (password: string, currentPassword?: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: "restoring",
  session: null,

  async restore() {
    try {
      const session = await authApi.restoreSession();
      set(
        session
          ? { status: "signedIn", session }
          : { status: "signedOut", session: null },
      );
    } catch {
      set({ status: "signedOut", session: null });
    }
  },

  async login(input) {
    const session = await authApi.login(input);
    set({ status: "signedIn", session });
  },

  async changePassword(password, currentPassword) {
    const session = await authApi.changePassword(password, currentPassword);
    set({ status: "signedIn", session });
  },

  async logout() {
    await authApi.logout().catch(() => undefined);
    set({ status: "signedOut", session: null });
  },
}));

// Sesija gali baigtis ir be logout() (pvz. nepavyko atnaujinti tokeno)
authApi.onSignedOut(() =>
  useAuthStore.setState({ status: "signedOut", session: null }),
);
