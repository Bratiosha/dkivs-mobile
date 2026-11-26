import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";

interface Props {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
}

export function EmptyState({ icon, title, description }: Props) {
  return (
    <View className="flex-1 items-center justify-center gap-3 px-8 py-6">
      <View className="h-14 w-14 items-center justify-center rounded-xl border border-dashed border-brand-200 bg-brand-50">
        <Ionicons name={icon} size={26} color="#0D2B4E" />
      </View>
      <Text className="font-display text-center text-xl uppercase tracking-wide text-ink">
        {title}
      </Text>
      <Text className="text-center text-[15px] leading-5 text-ink-muted">
        {description}
      </Text>
    </View>
  );
}
