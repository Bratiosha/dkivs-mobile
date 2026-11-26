import { Ionicons } from "@expo/vector-icons";
import { useState, type ComponentRef, type Ref } from "react";
import { Pressable, TextInput, View, type TextInputProps } from "react-native";
import { FieldLabel } from "@/components/ui/FieldLabel";
import { Text } from "@/components/ui/Text";
import { FONTS } from "@/constants/fonts";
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
      <FieldLabel>{label}</FieldLabel>

      <View
        className={cn(
          "flex-row gap-3 rounded-xl border bg-surface px-4",
          // Kelių eilučių laukas auga kartu su tekstu
          multiline ? "min-h-32 items-start py-3" : "h-[52px] items-center",
          error
            ? "border-danger-600"
            : focused
              ? "border-brand-600"
              : "border-surface-border",
        )}
      >
        {icon && (
          <Ionicons
            name={icon}
            size={20}
            color={focused ? "#0D2B4E" : "#8C96A5"}
          />
        )}
        <TextInput
          ref={ref}
          placeholderTextColor="#8C96A5"
          secureTextEntry={hidden}
          multiline={multiline}
          textAlignVertical={multiline ? "top" : undefined}
          style={{ fontFamily: FONTS.body }}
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
              color="#5A6577"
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
