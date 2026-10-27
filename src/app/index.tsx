import { Redirect } from "expo-router";

import { useAuthStore } from "@/features/auth";

/** Įėjimo taškas „/“: nukreipia pagal tai, ar naudotojas prisijungęs. */
export default function Index() {
  const isSignedIn = useAuthStore((s) => s.status === "signedIn");
  const mustChangePassword = useAuthStore(
    (s) => s.session?.user.mustChangePassword ?? false,
  );

  if (!isSignedIn) return <Redirect href="/login" />;
  return <Redirect href={mustChangePassword ? "/change-password" : "/home"} />;
}
