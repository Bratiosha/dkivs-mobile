import { Text, View } from "react-native";

import type { DateFieldProps } from "./DateField";

// Naršyklėje natyvus kalendorius neveikia — naudojamas <input type="date">.
// Spalvos ir dydžiai kaip TextField (tailwind.config.js).
const inputStyle = (hasError: boolean) => ({
  height: 56,
  borderRadius: 16,
  border: `1px solid ${hasError ? "#DC2626" : "#E2E8F0"}`,
  backgroundColor: "#FFFFFF",
  padding: "0 16px",
  fontSize: 16,
  fontFamily: "inherit",
  color: "#0F172A",
  outline: "none",
  boxSizing: "border-box" as const,
  width: "100%",
});

export function DateField({
  label,
  value,
  onChange,
  minimumDate,
  error,
}: DateFieldProps) {
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-medium text-ink">{label}</Text>
      <input
        type="date"
        aria-label={label}
        value={value}
        min={minimumDate}
        onChange={(e) => onChange(e.target.value)}
        style={inputStyle(Boolean(error))}
      />
      {error && <Text className="text-sm text-danger-600">{error}</Text>}
    </View>
  );
}
