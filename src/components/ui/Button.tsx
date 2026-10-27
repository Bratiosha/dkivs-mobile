import {
  ActivityIndicator,
  Pressable,
  Text,
  type PressableProps,
} from "react-native";

import { cn } from "@/utils/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger";

interface ButtonProps extends Omit<PressableProps, "children"> {
  title: string;
  variant?: Variant;
  loading?: boolean;
  className?: string;
}

const containerByVariant: Record<Variant, string> = {
  primary: "bg-brand-600 active:bg-brand-700",
  secondary: "bg-surface border border-surface-border active:bg-surface-muted",
  ghost: "bg-transparent active:bg-brand-50",
  danger: "bg-danger-50 active:opacity-80",
};

const textByVariant: Record<Variant, string> = {
  primary: "text-white",
  secondary: "text-ink",
  ghost: "text-brand-600",
  danger: "text-danger-600",
};

export function Button({
  title,
  variant = "primary",
  loading = false,
  disabled,
  className,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      className={cn(
        "h-14 flex-row items-center justify-center rounded-2xl px-5",
        containerByVariant[variant],
        isDisabled && "opacity-60",
        className,
      )}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === "primary" ? "#FFFFFF" : "#2557D6"}
        />
      ) : (
        <Text className={cn("text-base font-semibold", textByVariant[variant])}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}
