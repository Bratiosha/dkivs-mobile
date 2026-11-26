import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";
import { Pressable, Switch, View } from "react-native";
import { Text } from "@/components/ui/Text";

interface FormSwitchFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  hint?: string;
}

/** Taip / ne jungiklis, sujungtas su react-hook-form. */
export function FormSwitchField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
}: FormSwitchFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange } }) => (
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: Boolean(value) }}
          onPress={() => onChange(!value)}
          className="flex-row items-center gap-3 rounded-xl border border-surface-border bg-surface px-4 py-3"
        >
          <View className="flex-1 gap-0.5">
            <Text className="text-base text-ink">{label}</Text>
            {hint && <Text className="text-sm text-ink-muted">{hint}</Text>}
          </View>
          <Switch
            value={Boolean(value)}
            onValueChange={onChange}
            trackColor={{ true: "#0D2B4E", false: "#D8DDE5" }}
            thumbColor="#FFFFFF"
          />
        </Pressable>
      )}
    />
  );
}
