import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, {
  DateTimePickerAndroid,
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";

import { cn } from "@/utils/cn";
import { fromIsoDate, toIsoDate } from "@/utils/date";

export interface DateFieldProps {
  label: string;
  /** YYYY-MM-DD arba "" */
  value: string;
  onChange: (value: string) => void;
  /** YYYY-MM-DD — ankstesnių dienų pasirinkti negalima */
  minimumDate?: string;
  placeholder?: string;
  error?: string;
}

/**
 * Datos laukas su kalendoriumi. Android — sisteminis kalendoriaus langas,
 * iOS — kalendorius po lauku. Web versija: DateField.web.tsx.
 */
export function DateField({
  label,
  value,
  onChange,
  minimumDate,
  placeholder = "Pasirinkite datą",
  error,
}: DateFieldProps) {
  const [iosOpen, setIosOpen] = useState(false);

  const current = value
    ? fromIsoDate(value)
    : minimumDate
      ? fromIsoDate(minimumDate)
      : new Date();
  const min = minimumDate ? fromIsoDate(minimumDate) : undefined;

  const handleChange = (event: DateTimePickerEvent, date?: Date) => {
    if (event.type === "set" && date) onChange(toIsoDate(date));
  };

  const open = () => {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: current,
        mode: "date",
        minimumDate: min,
        firstDayOfWeek: 1,
        onChange: handleChange,
      });
    } else {
      setIosOpen((v) => !v);
    }
  };

  return (
    <View className="gap-1.5">
      <Text className="text-sm font-medium text-ink">{label}</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || placeholder}`}
        onPress={open}
        className={cn(
          "h-14 flex-row items-center gap-3 rounded-2xl border bg-surface px-4",
          error
            ? "border-danger-600"
            : iosOpen
              ? "border-brand-500"
              : "border-surface-border",
        )}
      >
        <Ionicons
          name="calendar-outline"
          size={20}
          color={iosOpen ? "#2557D6" : "#94A3B8"}
        />
        <Text
          className={cn(
            "flex-1 text-base",
            value ? "text-ink" : "text-ink-subtle",
          )}
        >
          {value || placeholder}
        </Text>
      </Pressable>

      {iosOpen && (
        <DateTimePicker
          value={current}
          mode="date"
          display="inline"
          locale="lt-LT"
          minimumDate={min}
          accentColor="#2557D6"
          onChange={(event, date) => {
            handleChange(event, date);
            setIosOpen(false);
          }}
        />
      )}

      {error && <Text className="text-sm text-danger-600">{error}</Text>}
    </View>
  );
}
