import {
  ActivityIndicator,
  Pressable,
  type PressableProps,
} from "react-native";

import { Text } from "@/components/ui/Text";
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
  secondary: "border border-brand-600 bg-surface active:bg-brand-50",
  ghost: "bg-transparent active:bg-brand-50",
  danger: "border border-danger-600 bg-surface active:bg-danger-50",
};

const textByVariant: Record<Variant, string> = {
  primary: "text-white",
  secondary: "text-brand-600",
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
        "h-[52px] flex-row items-center justify-center rounded-xl px-5",
        containerByVariant[variant],
        isDisabled && "opacity-50",
        className,
      )}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === "primary" ? "#FFFFFF" : "#0D2B4E"}
        />
      ) : (
        <Text
          className={cn(
            "font-display text-[17px] uppercase tracking-label",
            textByVariant[variant],
          )}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}
