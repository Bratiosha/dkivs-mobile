import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

interface Props {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
}

export function EmptyState({ icon, title, description }: Props) {
  return (
    <View className="flex-1 items-center justify-center gap-3 px-8">
      <View className="h-16 w-16 items-center justify-center rounded-full bg-brand-50">
        <Ionicons name={icon} size={28} color="#2557D6" />
      </View>
      <Text className="text-center text-lg font-semibold text-ink">
        {title}
      </Text>
      <Text className="text-center text-sm leading-5 text-ink-muted">
        {description}
      </Text>
    </View>
  );
}
