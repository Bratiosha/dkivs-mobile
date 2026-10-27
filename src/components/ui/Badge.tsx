import { Text, View } from "react-native";

import { cn } from "@/utils/cn";

type Tone = "brand" | "neutral" | "success" | "danger";

const tones: Record<Tone, { box: string; text: string }> = {
  brand: { box: "bg-brand-50", text: "text-brand-700" },
  neutral: { box: "bg-surface-muted", text: "text-ink-muted" },
  success: { box: "bg-success-50", text: "text-success-600" },
  danger: { box: "bg-danger-50", text: "text-danger-600" },
};

export function Badge({
  label,
  tone = "brand",
}: {
  label: string;
  tone?: Tone;
}) {
  return (
    <View className={cn("self-start rounded-full px-3 py-1", tones[tone].box)}>
      <Text className={cn("text-xs font-semibold", tones[tone].text)}>
        {label}
      </Text>
    </View>
  );
}
