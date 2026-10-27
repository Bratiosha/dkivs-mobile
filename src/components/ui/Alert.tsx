import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { cn } from "@/utils/cn";

type Tone = "danger" | "info";

const tones: Record<
  Tone,
  {
    box: string;
    text: string;
    color: string;
    icon: keyof typeof Ionicons.glyphMap;
  }
> = {
  danger: {
    box: "bg-danger-50",
    text: "text-danger-600",
    color: "#DC2626",
    icon: "alert-circle",
  },
  info: {
    box: "bg-brand-50",
    text: "text-brand-700",
    color: "#1D44AB",
    icon: "information-circle",
  },
};

export function Alert({
  message,
  tone = "danger",
}: {
  message: string;
  tone?: Tone;
}) {
  const t = tones[tone];
  return (
    <View
      accessibilityRole="alert"
      className={cn("flex-row items-start gap-2 rounded-2xl p-4", t.box)}
    >
      <Ionicons name={t.icon} size={20} color={t.color} />
      <Text className={cn("flex-1 text-sm leading-5", t.text)}>{message}</Text>
    </View>
  );
}
