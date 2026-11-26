import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { cn } from "@/utils/cn";

export type BadgeTone = "brand" | "neutral" | "success" | "danger" | "signal";

// Kaip antspaudas dokumente: rėmelis, didžiosios raidės
const tones: Record<BadgeTone, { box: string; text: string }> = {
  brand: { box: "border-brand-200 bg-brand-50", text: "text-brand-600" },
  neutral: {
    box: "border-surface-border bg-surface-muted",
    text: "text-ink-muted",
  },
  success: {
    box: "border-success-600/30 bg-success-50",
    text: "text-success-600",
  },
  danger: { box: "border-danger-600/30 bg-danger-50", text: "text-danger-600" },
  signal: { box: "border-signal/50 bg-signal-50", text: "text-signal-700" },
};

export function Badge({
  label,
  tone = "brand",
}: {
  label: string;
  tone?: BadgeTone;
}) {
  return (
    <View
      className={cn(
        "self-start rounded-md border px-2 py-0.5",
        tones[tone].box,
      )}
    >
      <Text
        className={cn(
          "font-display text-[13px] uppercase tracking-label",
          tones[tone].text,
        )}
      >
        {label}
      </Text>
    </View>
  );
}
