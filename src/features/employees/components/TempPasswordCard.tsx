import { View } from "react-native";
import { Text } from "@/components/ui/Text";

import { Alert, Card } from "@/components/ui";

import type { CreatedEmployee } from "../types";

/** Sukurtos paskyros prisijungimo duomenys, kuriuos vadovas perduoda darbuotojui. */
export function TempPasswordCard({ employee }: { employee: CreatedEmployee }) {
  return (
    <View className="gap-4">
      <Card className="gap-4">
        <View className="gap-0.5">
          <Text className="font-display text-[12px] uppercase tracking-label text-ink-subtle">
            El. paštas
          </Text>
          <Text selectable className="text-base text-ink">
            {employee.email}
          </Text>
        </View>
        <View className="gap-0.5">
          <Text className="font-display text-[12px] uppercase tracking-label text-ink-subtle">
            Laikinas slaptažodis
          </Text>
          <Text
            selectable
            className="font-mono text-2xl font-bold tracking-widest text-ink"
          >
            {employee.tempPassword}
          </Text>
        </View>
      </Card>
      <Alert
        tone="info"
        message="Perduokite šiuos duomenis darbuotojui. Slaptažodis rodomas tik dabar — prisijungęs pirmą kartą darbuotojas turės jį pakeisti."
      />
    </View>
  );
}
