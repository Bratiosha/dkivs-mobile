import { Text, View } from "react-native";

export function ScreenTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <View className="mb-6 gap-1">
      <Text className="text-2xl font-bold text-ink">{title}</Text>
      {subtitle && <Text className="text-sm text-ink-muted">{subtitle}</Text>}
    </View>
  );
}
