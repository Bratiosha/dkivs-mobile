import "../global.css";

import { router, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AppIntro } from "@/components/layout/AppIntro";
import { useAuthStore } from "@/features/auth";
import {
  onNotificationTap,
  registerForPushNotifications,
} from "@/lib/pushNotifications";

// Sisteminį splash paslepia AppIntro, kai pats nupieštas
SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const status = useAuthStore((s) => s.status);
  const mustChangePassword = useAuthStore(
    (s) => s.session?.user.mustChangePassword ?? false,
  );
  const restore = useAuthStore((s) => s.restore);
  const [introDone, setIntroDone] = useState(false);
  const finishIntro = useCallback(() => setIntroDone(true), []);

  useEffect(() => {
    restore();
  }, [restore]);

  const ready = status !== "restoring";
  const isSignedIn = status === "signedIn";
  const canUseApp = isSignedIn && !mustChangePassword;

  // Push pranešimai: įrenginio registracija ir paspaudimas → komandiruotė
  useEffect(() => {
    if (!canUseApp) return;
    registerForPushNotifications();
    return onNotificationTap((tripId) =>
      router.push({ pathname: "/trip/[id]", params: { id: tripId } }),
    );
  }, [canUseApp]);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {/* Kol atkuriama sesija, rodomas tik intro; po to programėlė atsiveria po juo */}
      {ready && (
        <AppNavigator
          isSignedIn={isSignedIn}
          mustChangePassword={mustChangePassword}
        />
      )}
      {!introDone && <AppIntro ready={ready} onFinish={finishIntro} />}
    </SafeAreaProvider>
  );
}

function AppNavigator({
  isSignedIn,
  mustChangePassword,
}: {
  isSignedIn: boolean;
  mustChangePassword: boolean;
}) {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={isSignedIn && !mustChangePassword}>
        <Stack.Screen name="(app)" />
        <Stack.Screen name="new-employee" options={{ presentation: "modal" }} />
        <Stack.Screen
          name="update-password"
          options={{ presentation: "modal" }}
        />
        <Stack.Screen name="new-trip" options={{ presentation: "modal" }} />
        <Stack.Screen name="trip/[id]" />
        <Stack.Screen name="employees" />
        <Stack.Screen name="employees/[id]" />
      </Stack.Protected>
      {/* Su laikinu slaptažodžiu pasiekiamas tik slaptažodžio keitimas */}
      <Stack.Protected guard={isSignedIn && mustChangePassword}>
        <Stack.Screen name="change-password" />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}
