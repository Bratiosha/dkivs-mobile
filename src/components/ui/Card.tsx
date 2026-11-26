import { View, type ViewProps } from "react-native";

import { cn } from "@/utils/cn";

/** Popierinis lapas ant pilko pagrindo. */
export function Card({
  className,
  ...props
}: ViewProps & { className?: string }) {
  return (
    <View
      className={cn(
        "rounded-2xl border border-surface-border bg-surface p-5",
        className,
      )}
      {...props}
    />
  );
}
