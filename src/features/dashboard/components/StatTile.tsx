import { Text, View } from "react-native";

export function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 gap-1 rounded-2xl border border-surface-border bg-surface p-4">
      <Text className="text-xs text-ink-muted">{label}</Text>
      <Text className="text-xl font-bold text-ink">{value}</Text>
    </View>
  );
}
