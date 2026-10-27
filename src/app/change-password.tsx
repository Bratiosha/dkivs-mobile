import { useState } from "react";

import { Screen } from "@/components/layout/Screen";
import { Button } from "@/components/ui";
import { AuthHeader, SetPasswordForm, useAuthStore } from "@/features/auth";

/** Rodomas iškart prisijungus su laikinu slaptažodžiu. */
export default function ChangePasswordScreen() {
  const logout = useAuthStore((s) => s.logout);
  const [loggingOut, setLoggingOut] = useState(false);

  const onLogout = async () => {
    setLoggingOut(true);
    await logout();
  };

  return (
    <Screen>
      <AuthHeader
        title="Pasikeiskite slaptažodį"
        subtitle="Prisijungėte su laikinu slaptažodžiu. Susikurkite savo slaptažodį, kad galėtumėte tęsti."
      />
      <SetPasswordForm />
      <Button
        title="Atsijungti"
        variant="ghost"
        loading={loggingOut}
        onPress={onLogout}
        className="mt-4"
      />
    </Screen>
  );
}
