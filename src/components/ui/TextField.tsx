import { Ionicons } from "@expo/vector-icons";
import { useState, type ComponentRef, type Ref } from "react";
import {
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";

import { cn } from "@/utils/cn";

export interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string;
  hint?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

export function TextField({
  label,
  error,
  hint,
  icon,
  secureTextEntry,
  multiline,
  className,
  onFocus,
  onBlur,
  ref,
  ...props
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(secureTextEntry);

  return (
    <View className="gap-1.5">
      <Text className="text-sm font-medium text-ink">{label}</Text>

      <View
        className={cn(
          "flex-row gap-3 rounded-2xl border bg-surface px-4",
          // Kelių eilučių laukas auga kartu su tekstu
          multiline ? "min-h-32 items-start py-3" : "h-14 items-center",
          error
            ? "border-danger-600"
            : focused
              ? "border-brand-500"
              : "border-surface-border",
        )}
      >
        {icon && (
          <Ionicons
            name={icon}
            size={20}
            color={focused ? "#2557D6" : "#94A3B8"}
          />
        )}
        <TextInput
          ref={ref}
          placeholderTextColor="#94A3B8"
          secureTextEntry={hidden}
          multiline={multiline}
          textAlignVertical={multiline ? "top" : undefined}
          className={cn(
            "flex-1 text-base text-ink",
            multiline && "min-h-24",
            className,
          )}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...props}
        />
        {secureTextEntry && (
          <Pressable
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={
              hidden ? "Rodyti slaptažodį" : "Slėpti slaptažodį"
            }
            onPress={() => setHidden((v) => !v)}
          >
            <Ionicons
              name={hidden ? "eye-outline" : "eye-off-outline"}
              size={20}
              color="#64748B"
            />
          </Pressable>
        )}
      </View>

      {error ? (
        <Text className="text-sm text-danger-600">{error}</Text>
      ) : hint ? (
        <Text className="text-sm text-ink-muted">{hint}</Text>
      ) : null}
    </View>
  );
}
