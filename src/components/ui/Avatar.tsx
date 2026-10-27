import { Text, View } from "react-native";

import { cn } from "@/utils/cn";

type Size = "md" | "lg";

const sizes: Record<Size, { box: string; text: string }> = {
  md: { box: "h-11 w-11", text: "text-base" },
  lg: { box: "h-16 w-16", text: "text-xl" },
};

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
        "items-center justify-center rounded-full bg-brand-100",
        sizes[size].box,
      )}
    >
      <Text className={cn("font-bold text-brand-700", sizes[size].text)}>
        {initials}
      </Text>
    </View>
  );
}
