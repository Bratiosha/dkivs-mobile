import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { Screen } from "@/components/layout/Screen";
import { ScreenTitle } from "@/components/layout/ScreenTitle";
import { Button } from "@/components/ui";
import {
  CreateEmployeeForm,
  TempPasswordCard,
  type CreatedEmployee,
} from "@/features/employees";

/** Vadovas / admin sukuria darbuotoją ir gauna laikiną slaptažodį. */
export default function NewEmployeeScreen() {
  const router = useRouter();
  const [created, setCreated] = useState<CreatedEmployee | null>(null);

  const close = () =>
    router.canGoBack() ? router.back() : router.replace("/profile");

  if (created) {
    return (
      <Screen>
        <ScreenTitle
          title="Paskyra sukurta"
          subtitle="Darbuotojas gali prisijungti šiais duomenimis."
        />
        <View className="gap-6">
          <TempPasswordCard employee={created} />
          <Button title="Baigti" onPress={close} />
          <Button
            title="Sukurti dar vieną"
            variant="ghost"
            onPress={() => setCreated(null)}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenTitle
        title="Naujas darbuotojas"
        subtitle="Bus sugeneruotas laikinas slaptažodis, kurį perduosite darbuotojui."
      />
      <CreateEmployeeForm onCreated={setCreated} />
      <Button
        title="Atšaukti"
        variant="ghost"
        onPress={close}
        className="mt-4"
      />
    </Screen>
  );
}
