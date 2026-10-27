import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { Screen } from "@/components/layout/Screen";
import { ScreenTitle } from "@/components/layout/ScreenTitle";
import { Alert, Button } from "@/components/ui";
import { SetPasswordForm } from "@/features/auth";

/** Slaptažodžio keitimas iš profilio (savo noru, ne laikinojo). */
export default function UpdatePasswordScreen() {
  const router = useRouter();
  const [done, setDone] = useState(false);

  const close = () =>
    router.canGoBack() ? router.back() : router.replace("/profile");

  return (
    <Screen>
      <ScreenTitle
        title="Keisti slaptažodį"
        subtitle="Įveskite dabartinį slaptažodį ir susikurkite naują."
      />
      {done ? (
        <View className="gap-6">
          <Alert tone="info" message="Slaptažodis pakeistas." />
          <Button title="Grįžti" onPress={close} />
        </View>
      ) : (
        <>
          <SetPasswordForm
            requireCurrentPassword
            onSuccess={() => setDone(true)}
          />
          <Button
            title="Atšaukti"
            variant="ghost"
            onPress={close}
            className="mt-4"
          />
        </>
      )}
    </Screen>
  );
}
