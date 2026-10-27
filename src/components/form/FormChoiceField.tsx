import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";
import { Pressable, Text, View } from "react-native";

import { cn } from "@/utils/cn";

export interface Choice {
  value: string;
  label: string;
}

interface FormChoiceFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  choices: Choice[];
}

/** Vieno pasirinkimo laukas (mygtukai-žetonai), sujungtas su react-hook-form. */
export function FormChoiceField<T extends FieldValues>({
  control,
  name,
  label,
  choices,
}: FormChoiceFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange }, fieldState: { error } }) => (
        <View className="gap-1.5">
          <Text className="text-sm font-medium text-ink">{label}</Text>
          <View className="flex-row flex-wrap gap-2">
            {choices.map((choice) => {
              const selected = choice.value === value;
              return (
                <Pressable
                  key={choice.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => onChange(choice.value)}
                  className={cn(
                    "rounded-full border px-4 py-2.5",
                    selected
                      ? "border-brand-600 bg-brand-50"
                      : "border-surface-border bg-surface active:bg-surface-muted",
                  )}
                >
                  <Text
                    className={cn(
                      "text-sm font-medium",
                      selected ? "text-brand-700" : "text-ink",
                    )}
                  >
                    {choice.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {error && (
            <Text className="text-sm text-danger-600">{error.message}</Text>
          )}
        </View>
      )}
    />
  );
}
