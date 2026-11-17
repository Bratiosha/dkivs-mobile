import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

import { Badge } from "@/components/ui";
import { REPORT_STATUS_LABELS, TRIP_STATUS_LABELS } from "@/constants/trips";
import type { TripRequest } from "@/types/domain";
import { daysBetween, formatDateRange } from "@/utils/date";
import { getFullName } from "@/utils/user";

import { formatMoney, REPORT_STATUS_TONES, STATUS_TONES } from "../format";

function Detail({
  icon,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
}) {
  return (
    <View className="flex-row items-center gap-2">
      <Ionicons name={icon} size={16} color="#64748B" />
      <Text className="flex-1 text-sm text-ink-muted">{text}</Text>
    </View>
  );
}

export function TripCard({
  trip,
  showEmployee = false,
  onPress,
}: {
  trip: TripRequest;
  /** Tvirtinimų sąraše rodomas pateikęs darbuotojas */
  showEmployee?: boolean;
  onPress: () => void;
}) {
  const days = daysBetween(trip.startDate, trip.endDate);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="gap-3 rounded-3xl border border-surface-border bg-surface p-5 active:bg-surface-muted"
    >
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-0.5">
          {showEmployee && (
            <Text className="text-sm font-medium text-brand-600">
              {getFullName(trip.employee)}
            </Text>
          )}
          <Text className="text-lg font-semibold text-ink">
            {trip.destination}, {trip.country}
          </Text>
        </View>
        {/* Patvirtintai — ataskaitos eiga informatyvesnė už „Patvirtinta“ */}
        {trip.status === "approved" && trip.reportStatus !== "open" ? (
          <Badge
            label={REPORT_STATUS_LABELS[trip.reportStatus]}
            tone={REPORT_STATUS_TONES[trip.reportStatus]}
          />
        ) : (
          <Badge
            label={TRIP_STATUS_LABELS[trip.status]}
            tone={STATUS_TONES[trip.status]}
          />
        )}
      </View>
      <Text className="text-sm text-ink" numberOfLines={2}>
        {trip.purpose}
      </Text>
      <View className="flex-row items-end gap-2">
        <View className="flex-1 gap-1.5">
          <Detail
            icon="calendar-outline"
            text={`${formatDateRange(trip.startDate, trip.endDate)} · ${days} d.`}
          />
          {trip.estimatedCost !== null && (
            <Detail
              icon="cash-outline"
              text={formatMoney(trip.estimatedCost)}
            />
          )}
        </View>
        <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
      </View>
    </Pressable>
  );
}
