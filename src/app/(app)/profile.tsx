import { useRouter } from "expo-router";
import { useState } from "react";

import { Screen } from "@/components/layout/Screen";
import { Button } from "@/components/ui";
import { EMPLOYEE_CREATOR_ROLES } from "@/constants/roles";
import { useAuthStore, useSession } from "@/features/auth";
import { ProfileDetails } from "@/features/profile";

export default function ProfileScreen() {
  const router = useRouter();
  const session = useSession();
  const logout = useAuthStore((s) => s.logout);
  const [loggingOut, setLoggingOut] = useState(false);
  const canCreateEmployees = EMPLOYEE_CREATOR_ROLES.includes(session.user.role);

  const onLogout = async () => {
    setLoggingOut(true);
    await logout();
  };

  return (
    <Screen edges={["top"]} contentClassName="gap-6">
      <ProfileDetails session={session} />
      <Button
        title="Keisti slaptažodį"
        variant="secondary"
        onPress={() => router.push("/update-password")}
      />
      {canCreateEmployees && (
        <Button
          title="Darbuotojai"
          variant="secondary"
          onPress={() => router.push("/employees")}
        />
      )}
      {session.user.role === "admin" && (
        <Button
          title="Padaliniai ir nustatymai"
          variant="secondary"
          onPress={() => router.push("/departments")}
        />
      )}
      {session.user.role === "admin" && (
        <Button
          title="Dokumentų šablonai"
          variant="secondary"
          onPress={() => router.push("/templates")}
        />
      )}
      {session.user.role === "admin" && (
        <Button
          title="Veiksmų žurnalas"
          variant="secondary"
          onPress={() => router.push("/audit-log")}
        />
      )}
      <Button
        title="Atsijungti"
        variant="danger"
        loading={loggingOut}
        onPress={onLogout}
      />
    </Screen>
  );
}
