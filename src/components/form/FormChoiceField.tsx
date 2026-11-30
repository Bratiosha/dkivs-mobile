import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";
import { Pressable, View } from "react-native";
import { FieldLabel } from "@/components/ui/FieldLabel";
import { Text } from "@/components/ui/Text";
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
  /** Keli pasirinkimai — reikšmė yra masyvas */
  multiple?: boolean;
}

/** Vieno (arba kelių — multiple) pasirinkimo laukas (mygtukai-žetonai), sujungtas su react-hook-form. */
export function FormChoiceField<T extends FieldValues>({
  control,
  name,
  label,
  choices,
  multiple = false,
}: FormChoiceFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange }, fieldState: { error } }) => (
        <View className="gap-1.5">
          <FieldLabel>{label}</FieldLabel>
          <View className="flex-row flex-wrap gap-2">
            {choices.map((choice) => {
              const list: string[] = Array.isArray(value) ? value : [];
              const selected = multiple
                ? list.includes(choice.value)
                : choice.value === value;
              const toggle = () =>
                onChange(
                  selected
                    ? list.filter((v) => v !== choice.value)
                    : [...list, choice.value],
                );
              return (
                <Pressable
                  key={choice.value}
                  accessibilityRole={multiple ? "checkbox" : "radio"}
                  accessibilityState={
                    multiple ? { checked: selected } : { selected }
                  }
                  onPress={multiple ? toggle : () => onChange(choice.value)}
                  className={cn(
                    "rounded-lg border px-3.5 py-2.5",
                    selected
                      ? "border-brand-600 bg-brand-600"
                      : "border-surface-border bg-surface active:bg-surface-muted",
                  )}
                >
                  <Text
                    className={cn(
                      "text-[15px] font-medium",
                      selected ? "text-white" : "text-ink",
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
