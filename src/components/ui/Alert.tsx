import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { cn } from "@/utils/cn";

type Tone = "danger" | "warning" | "info";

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
    box: "border-danger-600/30 bg-danger-50",
    text: "text-danger-600",
    color: "#C8371E",
    icon: "alert-circle",
  },
  warning: {
    box: "border-signal/50 bg-signal-50",
    text: "text-signal-700",
    color: "#7A4E00",
    icon: "warning",
  },
  info: {
    box: "border-brand-200 bg-brand-50",
    text: "text-brand-700",
    color: "#081E38",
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
      className={cn(
        "flex-row items-start gap-2.5 rounded-xl border p-3.5",
        t.box,
      )}
    >
      <Ionicons name={t.icon} size={19} color={t.color} />
      <Text className={cn("flex-1 text-[15px] leading-5", t.text)}>
        {message}
      </Text>
    </View>
  );
}
