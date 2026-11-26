import { View } from "react-native";
import { Text } from "@/components/ui/Text";

import { Screen } from "@/components/layout/Screen";
import { AuthHeader, DemoAccounts, LoginForm } from "@/features/auth";
import React from "react";

export default function LoginScreen() {
  return (
    <Screen contentClassName="justify-center">
      <AuthHeader
        title="Prisijungimas"
        subtitle="Komandiruočių ir išlaidų valdymas jūsų įmonėje."
      />

      <LoginForm />

      <Text className="mt-8 text-center text-sm leading-5 text-ink-muted">
        Naujas darbuotojas? Prisijunkite su laikinu slaptažodžiu, kurį gavote iš
        vadovo - iškart galėsite jį pakeisti.
      </Text>

      <View className="mt-auto pt-8">
        <DemoAccounts />
      </View>
    </Screen>
  );
}
