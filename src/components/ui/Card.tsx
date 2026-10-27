import { View, type ViewProps } from "react-native";

import { cn } from "@/utils/cn";

export function Card({
  className,
  ...props
}: ViewProps & { className?: string }) {
  return (
    <View
      className={cn(
        "rounded-3xl border border-surface-border bg-surface p-5",
        className,
      )}
      {...props}
    />
  );
}
