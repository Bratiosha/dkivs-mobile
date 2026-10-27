import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

export function AuthHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <View className="mb-8 gap-6">
      <View className="h-14 w-14 items-center justify-center rounded-2xl bg-brand-600">
        <Ionicons name="airplane" size={28} color="#FFFFFF" />
      </View>
      <View className="gap-2">
        <Text className="text-3xl font-bold text-ink">{title}</Text>
        <Text className="text-base leading-6 text-ink-muted">{subtitle}</Text>
      </View>
    </View>
  );
}
