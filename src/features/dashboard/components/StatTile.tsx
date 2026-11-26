import { View } from "react-native";

import { Text } from "@/components/ui/Text";

export function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-w-0 flex-1 gap-1 rounded-xl border border-surface-border bg-surface px-3.5 py-3">
      <Text
        className="font-display text-[12px] uppercase tracking-label text-ink-subtle"
        numberOfLines={1}
      >
        {label}
      </Text>
      <Text
        className="font-mono text-[20px] font-bold text-ink"
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
    </View>
  );
}
