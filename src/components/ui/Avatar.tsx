import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { cn } from "@/utils/cn";

type Size = "md" | "lg";

const sizes: Record<Size, { box: string; text: string }> = {
  md: { box: "h-11 w-11 rounded-lg", text: "text-lg" },
  lg: { box: "h-16 w-16 rounded-xl", text: "text-2xl" },
};

/** Inicialai kvadrate — kaip nuotraukos vieta dokumente. */
export function Avatar({
  initials,
  size = "md",
}: {
  initials: string;
  size?: Size;
}) {
  return (
    <View
      className={cn(
        "items-center justify-center bg-brand-600",
        sizes[size].box,
      )}
    >
      <Text
        className={cn(
          "font-display font-bold tracking-label text-white",
          sizes[size].text,
        )}
      >
        {initials}
      </Text>
    </View>
  );
}
