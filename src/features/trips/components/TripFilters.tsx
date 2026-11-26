import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, ScrollView, TextInput, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { FONTS } from "@/constants/fonts";
import { TRIP_STATUS_LABELS } from "@/constants/trips";
import type { TripStatus } from "@/types/domain";
import { cn } from "@/utils/cn";

import {
  EMPTY_SEARCH,
  isSearchActive,
  type TripSearch,
  type TripTimeFilter,
} from "../search";

const TIMES: { value: TripTimeFilter; label: string }[] = [
  { value: "all", label: "Visos datos" },
  { value: "upcoming", label: "Būsimos" },
  { value: "ongoing", label: "Vyksta dabar" },
  { value: "past", label: "Praėjusios" },
];

const STATUSES: TripStatus[] = [
  "pending",
  "returned",
  "approved",
  "rejected",
  "cancelled",
];

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={cn(
        "rounded-full border px-3 py-1.5",
        selected
          ? "border-brand-600 bg-brand-50"
          : "border-surface-border bg-surface",
      )}
    >
      <Text
        className={cn(
          "text-[13px] font-medium",
          selected ? "text-brand-600" : "text-ink-muted",
        )}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Paieškos laukas ir filtrai komandiruočių sąrašams (F-14). */
export function TripFilters({
  value,
  onChange,
  showStatus = true,
  placeholder = "Ieškoti: nr., miestas, tikslas…",
  resultCount,
}: {
  value: TripSearch;
  onChange: (value: TripSearch) => void;
  /** Būsenos filtras (tvirtinimų ekrane būseną jau parenka skirtukai) */
  showStatus?: boolean;
  placeholder?: string;
  /** Rodoma, kai filtras aktyvus */
  resultCount?: number;
}) {
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const active = isSearchActive(value);
  const filtersActive = value.status !== null || value.time !== "all";

  return (
    <View className="gap-2.5">
      <View className="flex-row gap-2">
        <View
          className={cn(
            "h-[46px] flex-1 flex-row items-center gap-2 rounded-xl border bg-surface px-3.5",
            focused ? "border-brand-600" : "border-surface-border",
          )}
        >
          <Ionicons name="search" size={18} color="#8C96A5" />
          <TextInput
            value={value.query}
            onChangeText={(query) => onChange({ ...value, query })}
            placeholder={placeholder}
            placeholderTextColor="#8C96A5"
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            accessibilityLabel="Paieška"
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={{ fontFamily: FONTS.body }}
            className="flex-1 text-base text-ink"
          />
          {value.query !== "" && (
            <Pressable
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Išvalyti paiešką"
              onPress={() => onChange({ ...value, query: "" })}
            >
              <Ionicons name="close-circle" size={18} color="#8C96A5" />
            </Pressable>
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Filtrai"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen((v) => !v)}
          className={cn(
            "h-[46px] w-[46px] items-center justify-center rounded-xl border",
            filtersActive
              ? "border-brand-600 bg-brand-600"
              : "border-surface-border bg-surface",
          )}
        >
          <Ionicons
            name="options-outline"
            size={20}
            color={filtersActive ? "#FFFFFF" : "#0D2B4E"}
          />
        </Pressable>
      </View>

      {open && (
        <View className="gap-2">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2"
          >
            {TIMES.map((t) => (
              <Chip
                key={t.value}
                label={t.label}
                selected={value.time === t.value}
                onPress={() => onChange({ ...value, time: t.value })}
              />
            ))}
          </ScrollView>
          {showStatus && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-2"
            >
              <Chip
                label="Visos būsenos"
                selected={value.status === null}
                onPress={() => onChange({ ...value, status: null })}
              />
              {STATUSES.map((s) => (
                <Chip
                  key={s}
                  label={TRIP_STATUS_LABELS[s]}
                  selected={value.status === s}
                  onPress={() => onChange({ ...value, status: s })}
                />
              ))}
            </ScrollView>
          )}
        </View>
      )}

      {active && resultCount !== undefined && (
        <View className="flex-row items-center justify-between">
          <Text className="font-mono text-[12px] text-ink-muted">
            Rasta: {resultCount}
          </Text>
          <Pressable
            hitSlop={8}
            accessibilityRole="button"
            onPress={() => onChange(EMPTY_SEARCH)}
          >
            <Text className="text-[13px] font-medium text-brand-500">
              Išvalyti filtrus
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
