import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { cn } from "@/utils/cn";
import { MONTH_NAMES, monthGrid, todayIso, WEEKDAYS_SHORT } from "@/utils/date";

interface CalendarProps {
  /** Pasirinkta data YYYY-MM-DD arba "" */
  value: string;
  onSelect: (iso: string) => void;
  /** Ankstesnių dienų pasirinkti negalima */
  minimumDate?: string;
  /** Laikotarpio pradžia — dienos iki pasirinktos paryškinamos */
  rangeStart?: string;
}

/** Kalendorius DKIVS stiliumi: mėnuo, savaitė nuo pirmadienio, laikotarpis. */
export function Calendar({
  value,
  onSelect,
  minimumDate,
  rangeStart,
}: CalendarProps) {
  const today = todayIso();
  const initial = value || minimumDate || today;
  const [view, setView] = useState(() => ({
    year: Number(initial.slice(0, 4)),
    month: Number(initial.slice(5, 7)) - 1,
  }));

  const cells = monthGrid(view.year, view.month);
  // Suskaidoma į savaites; paskutinė savaitė papildoma tuščiais langeliais
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    const week = cells.slice(i, i + 7);
    while (week.length < 7) week.push(null);
    weeks.push(week);
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  // Ankstesnis mėnuo neprieinamas, jei visas jis prieš minimalią datą
  const prevMonthLast = `${view.month === 0 ? view.year - 1 : view.year}-${pad(view.month === 0 ? 12 : view.month)}-31`;
  const canGoBack = !minimumDate || prevMonthLast >= minimumDate;

  const shift = (delta: number) =>
    setView(({ year, month }) => {
      const m = month + delta;
      return { year: year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 };
    });

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ankstesnis mėnuo"
          disabled={!canGoBack}
          onPress={() => shift(-1)}
          hitSlop={8}
          className={cn(
            "h-10 w-10 items-center justify-center rounded-lg border border-surface-border",
            !canGoBack && "opacity-30",
          )}
        >
          <Ionicons name="chevron-back" size={18} color="#0D2B4E" />
        </Pressable>
        <View className="flex-row items-baseline gap-2">
          <Text className="font-display text-2xl font-bold uppercase tracking-wide text-ink">
            {MONTH_NAMES[view.month]}
          </Text>
          <Text className="font-mono text-base text-ink-muted">
            {view.year}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Kitas mėnuo"
          onPress={() => shift(1)}
          hitSlop={8}
          className="h-10 w-10 items-center justify-center rounded-lg border border-surface-border"
        >
          <Ionicons name="chevron-forward" size={18} color="#0D2B4E" />
        </Pressable>
      </View>

      <View style={styles.week}>
        {WEEKDAYS_SHORT.map((d, i) => (
          <Text
            key={d}
            style={styles.weekday}
            className={cn(
              "font-display text-center text-[13px] uppercase tracking-label",
              // Savaitgalis — šiek tiek blankiau
              i >= 5 ? "text-ink-subtle" : "text-ink-muted",
            )}
          >
            {d}
          </Text>
        ))}
      </View>

      {/* Kiekviena savaitė — atskira eilutė su 7 vienodais langeliais.
          Dydžiai per style: procentiniai plotis / aspect-square per className
          ne visur pritaikomi ir dienos „nuslysta“ po kitomis savaitės dienomis */}
      <View style={styles.grid}>
        {weeks.map((week, w) => (
          <View key={w} style={styles.week}>
            {week.map((iso, i) => {
              if (!iso)
                return <View key={`empty-${w}-${i}`} style={styles.cell} />;

              const disabled = !!minimumDate && iso < minimumDate;
              const selected = iso === value;
              const isRangeStart = !!rangeStart && iso === rangeStart;
              const inRange =
                !!rangeStart && !!value && iso > rangeStart && iso < value;
              const isToday = iso === today;

              return (
                <View key={iso} style={styles.cell}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={iso}
                    accessibilityState={{ selected, disabled }}
                    disabled={disabled}
                    onPress={() => onSelect(iso)}
                    style={styles.day}
                    className={cn(
                      selected && "bg-brand-600",
                      inRange && "bg-brand-50",
                      isRangeStart && !selected && "border-2 border-brand-600",
                      !selected && !disabled && "active:bg-brand-50",
                      disabled && "opacity-30",
                    )}
                  >
                    <Text
                      className={cn(
                        "font-mono text-[15px]",
                        selected ? "font-bold text-white" : "text-ink",
                      )}
                    >
                      {Number(iso.slice(8, 10))}
                    </Text>
                    {/* Šiandiena — gintarinis taškas, kaip švieslentėje */}
                    {isToday && (
                      <View
                        className={cn(
                          "absolute bottom-1 h-1 w-1 rounded-full",
                          selected ? "bg-white" : "bg-signal",
                        )}
                      />
                    )}
                  </Pressable>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 2 },
  week: { flexDirection: "row", gap: 2 },
  // flex: 1 — 7 lygūs stulpeliai; aspectRatio — kvadratiniai langeliai
  cell: { flex: 1, aspectRatio: 1 },
  weekday: { flex: 1 },
  day: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
});
