import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Calendar } from "@/components/ui/Calendar";
import { FieldLabel } from "@/components/ui/FieldLabel";
import { Text } from "@/components/ui/Text";
import { cn } from "@/utils/cn";
import { formatTicketDate } from "@/utils/date";

export interface DateFieldProps {
  label: string;
  /** YYYY-MM-DD arba "" */
  value: string;
  onChange: (value: string) => void;
  /** YYYY-MM-DD — ankstesnių dienų pasirinkti negalima */
  minimumDate?: string;
  /** Laikotarpio pradžia — kalendoriuje paryškinamos dienos iki pasirinktos */
  rangeStart?: string;
  placeholder?: string;
  error?: string;
}

/**
 * Datos laukas su DKIVS kalendoriumi (vienodas telefone ir naršyklėje).
 * Kalendorius atsidaro apačioje iššokančiame lange.
 */
export function DateField({
  label,
  value,
  onChange,
  minimumDate,
  rangeStart,
  placeholder = "Pasirinkite datą",
  error,
}: DateFieldProps) {
  const [open, setOpen] = useState(false);

  return (
    <View className="gap-1.5">
      <FieldLabel>{label}</FieldLabel>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || placeholder}`}
        onPress={() => setOpen(true)}
        className={cn(
          "h-[52px] flex-row items-center gap-3 rounded-xl border bg-surface px-4",
          error
            ? "border-danger-600"
            : open
              ? "border-brand-600"
              : "border-surface-border",
        )}
      >
        <Ionicons
          name="calendar-outline"
          size={20}
          color={open ? "#0D2B4E" : "#8C96A5"}
        />
        <Text
          className={
            value
              ? "flex-1 font-mono text-[15px] text-ink"
              : "flex-1 text-base text-ink-subtle"
          }
        >
          {value ? formatTicketDate(value) : placeholder}
        </Text>
      </Pressable>

      {error && <Text className="text-sm text-danger-600">{error}</Text>}

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <View className="flex-1 justify-end">
          {/* Fonas — paspaudus uždaroma */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Uždaryti kalendorių"
            onPress={() => setOpen(false)}
            className="absolute inset-0 bg-ink/40"
          />
          <SafeAreaView
            edges={["bottom"]}
            className="w-full max-w-[520px] self-center rounded-t-2xl bg-surface"
          >
            <View className="gap-4 px-5 pb-4 pt-3">
              <View className="h-1 w-10 self-center rounded-full bg-surface-border" />
              <FieldLabel>{label}</FieldLabel>
              <Calendar
                value={value}
                minimumDate={minimumDate}
                rangeStart={rangeStart}
                onSelect={(iso) => {
                  onChange(iso);
                  setOpen(false);
                }}
              />
              <Button
                title="Atšaukti"
                variant="ghost"
                onPress={() => setOpen(false)}
              />
            </View>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}
