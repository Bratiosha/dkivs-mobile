import { View } from "react-native";

import { Text } from "@/components/ui/Text";

/** Ekrano antraštė: aukštos siauros didžiosios raidės, kaip ženkluose. */
export function ScreenTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <View className="mb-6 gap-1">
      <Text className="font-display text-[32px] font-bold uppercase leading-9 tracking-wide text-ink">
        {title}
      </Text>
      {subtitle && (
        <Text className="text-[15px] text-ink-muted">{subtitle}</Text>
      )}
    </View>
  );
}
