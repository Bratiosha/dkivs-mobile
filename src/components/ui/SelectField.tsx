import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { FlatList, Modal, Pressable, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { FieldLabel } from "@/components/ui/FieldLabel";
import { Text } from "@/components/ui/Text";
import { FONTS } from "@/constants/fonts";
import { cn } from "@/utils/cn";

export interface SelectOption {
  value: string;
  label: string;
  /** Papildomas tekstas dešinėje, pvz. „44 €“ */
  hint?: string;
}

export interface SelectFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  error?: string;
  hint?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}

/** Laukas, atidarantis sąrašą su paieška (daug pasirinkimų, pvz. šalys). */
export function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder = "Pasirinkite",
  error,
  hint,
  icon,
}: SelectFieldProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = options.find((o) => o.value === value);
  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("lt");
    if (!q) return options;
    return options.filter((o) => o.label.toLocaleLowerCase("lt").includes(q));
  }, [options, query]);

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  return (
    <View className="gap-1.5">
      <FieldLabel>{label}</FieldLabel>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        onPress={() => setOpen(true)}
        className={cn(
          "h-[52px] flex-row items-center gap-3 rounded-xl border bg-surface px-4",
          error ? "border-danger-600" : "border-surface-border",
        )}
      >
        {icon && <Ionicons name={icon} size={20} color="#8C96A5" />}
        <Text
          className={cn(
            "flex-1 text-base",
            selected ? "text-ink" : "text-ink-subtle",
          )}
          numberOfLines={1}
        >
          {selected?.label ?? (value || placeholder)}
        </Text>
        <Ionicons name="chevron-down" size={18} color="#8C96A5" />
      </Pressable>
      {error ? (
        <Text className="text-sm text-danger-600">{error}</Text>
      ) : hint ? (
        <Text className="text-sm text-ink-muted">{hint}</Text>
      ) : null}

      <Modal
        visible={open}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={close}
      >
        <SafeAreaView className="flex-1 bg-surface-muted">
          <View className="flex-row items-center justify-between px-6 pb-3 pt-4">
            <Text className="font-display text-2xl font-bold uppercase tracking-wide text-ink">
              {label}
            </Text>
            <Pressable accessibilityRole="button" onPress={close} hitSlop={12}>
              <Text className="font-display text-[17px] uppercase tracking-label text-brand-600">
                Uždaryti
              </Text>
            </Pressable>
          </View>
          <View className="mx-6 mb-3 h-12 flex-row items-center gap-2 rounded-xl border border-surface-border bg-surface px-4">
            <Ionicons name="search" size={18} color="#8C96A5" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Ieškoti…"
              placeholderTextColor="#8C96A5"
              autoFocus
              autoCorrect={false}
              style={{ fontFamily: FONTS.body }}
              className="flex-1 text-base text-ink"
            />
          </View>
          <FlatList
            data={filtered}
            keyExtractor={(o) => o.value}
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="px-6 pb-8"
            renderItem={({ item }) => {
              const isSelected = item.value === value;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => {
                    onChange(item.value);
                    close();
                  }}
                  className="flex-row items-center gap-3 border-b border-surface-border py-3.5 active:opacity-60"
                >
                  <Text
                    className={cn(
                      "flex-1 text-base",
                      isSelected ? "font-semibold text-brand-700" : "text-ink",
                    )}
                  >
                    {item.label}
                  </Text>
                  {item.hint && (
                    <Text className="font-mono text-sm text-ink-muted">
                      {item.hint}
                    </Text>
                  )}
                  {isSelected && (
                    <Ionicons name="checkmark" size={20} color="#0D2B4E" />
                  )}
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <Text className="py-6 text-center text-sm text-ink-muted">
                Nieko nerasta
              </Text>
            }
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}
