import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { formatMoney } from "@/features/trips";

import type { BarDatum } from "../types";

const pct = (value: number, max: number) =>
  max > 0 ? `${Math.min(100, (value / max) * 100)}%` : "0%";

/**
 * Horizontalios juostos: viena spalva (dydis = ilgis), reikšmė užrašyta
 * šalia, todėl skaičius nepriklauso nuo spalvos. Su `target` — plano žymė.
 */
export function BarList({
  data,
  showVariance = false,
}: {
  data: BarDatum[];
  /** Plano ir fakto skirtumas procentais */
  showVariance?: boolean;
}) {
  const max = Math.max(0, ...data.map((d) => Math.max(d.value, d.target ?? 0)));

  return (
    <View className="gap-3.5">
      {data.map((d) => {
        const variance =
          d.target !== undefined && d.target > 0
            ? Math.round(((d.value - d.target) / d.target) * 100)
            : null;
        return (
          <View key={d.label} className="gap-1.5">
            <View className="flex-row items-baseline justify-between gap-3">
              <Text className="flex-1 text-[15px] text-ink" numberOfLines={1}>
                {d.label}
              </Text>
              <Text className="font-mono text-sm font-bold text-ink">
                {formatMoney(d.value)}
              </Text>
            </View>
            <View className="relative h-2.5 justify-center">
              <View className="absolute inset-x-0 h-2.5 rounded-full bg-surface-muted" />
              <View
                className="h-2.5 rounded-full bg-brand-600"
                style={{ width: pct(d.value, max) as `${number}%` }}
              />
              {d.target !== undefined && (
                // Plano žymė — ploni vertikalūs brūkšniai virš juostos
                <View
                  className="absolute h-4 w-[3px] rounded-sm bg-signal"
                  style={{
                    left: pct(d.target, max) as `${number}%`,
                    marginLeft: -1.5,
                  }}
                />
              )}
            </View>
            {showVariance && d.target !== undefined && (
              <View className="flex-row items-center gap-1">
                {variance !== null && variance > 0 && (
                  <Ionicons name="alert-circle" size={13} color="#C8371E" />
                )}
                <Text className="font-mono text-xs text-ink-muted">
                  Planas {formatMoney(d.target)}
                  {variance !== null &&
                    ` · ${variance > 0 ? "viršyta" : "sutaupyta"} ${Math.abs(variance)} %`}
                </Text>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}
