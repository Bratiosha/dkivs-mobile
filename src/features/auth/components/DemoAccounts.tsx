import { View } from "react-native";
import { Text } from "@/components/ui/Text";

/** Testinių paskyrų sąrašas — rodomas tik kūrimo režimu (__DEV__). */
export function DemoAccounts() {
  if (!__DEV__) return null;

  return (
    <View className="gap-1 rounded-2xl border border-dashed border-surface-border p-4">
      <Text className="text-xs font-semibold uppercase text-ink-subtle">
        Testinės paskyros
      </Text>
      <Text className="text-xs text-ink-muted">
        jonas@baltlog.lt — darbuotojas
      </Text>
      <Text className="text-xs text-ink-muted">ruta@baltlog.lt — vadovė</Text>
      <Text className="text-xs text-ink-muted">admin@baltlog.lt — admin</Text>
      <Text className="text-xs text-ink-muted">
        tomas@jurutech.lt — kita įmonė
      </Text>
      <Text className="text-xs text-ink-muted">
        Laikinas slaptažodis: Laikinas123
      </Text>
    </View>
  );
}
