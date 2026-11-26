import "../global.css";

// Importuojama po vieną storį — kitaip į programėlę patektų visi (~50 failų)
import { Barlow_400Regular } from "@expo-google-fonts/barlow/400Regular";
import { Barlow_500Medium } from "@expo-google-fonts/barlow/500Medium";
import { Barlow_600SemiBold } from "@expo-google-fonts/barlow/600SemiBold";
import { Barlow_700Bold } from "@expo-google-fonts/barlow/700Bold";
import { BarlowCondensed_600SemiBold } from "@expo-google-fonts/barlow-condensed/600SemiBold";
import { BarlowCondensed_700Bold } from "@expo-google-fonts/barlow-condensed/700Bold";
import { JetBrainsMono_500Medium } from "@expo-google-fonts/jetbrains-mono/500Medium";
import { JetBrainsMono_700Bold } from "@expo-google-fonts/jetbrains-mono/700Bold";
import { useFonts } from "expo-font";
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
  const [fontsLoaded, fontError] = useFonts({
    Barlow_400Regular,
    Barlow_500Medium,
    Barlow_600SemiBold,
    Barlow_700Bold,
    BarlowCondensed_600SemiBold,
    BarlowCondensed_700Bold,
    JetBrainsMono_500Medium,
    JetBrainsMono_700Bold,
  });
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

  // Kol kraunami šriftai, lieka sisteminis splash (kad tekstas neperšoktų).
  // Nepavykus įkelti — tęsiama su sistemos šriftu.
  if (!fontsLoaded && !fontError) return null;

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
        <Stack.Screen
          name="edit-trip/[id]"
          options={{ presentation: "modal" }}
        />
        <Stack.Screen name="employees" />
        <Stack.Screen name="employees/[id]" />
        <Stack.Screen name="reports" />
        <Stack.Screen name="audit-log" />
        <Stack.Screen name="departments" />
        <Stack.Screen name="templates" />
        <Stack.Screen name="archive" />
        <Stack.Screen name="notifications" />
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
