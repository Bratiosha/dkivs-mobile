import { Ionicons } from "@expo/vector-icons";
import { Pressable, View } from "react-native";

import { Badge } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import {
  REPORT_STATUS_LABELS,
  formatTransports,
  TRIP_STATUS_LABELS,
} from "@/constants/trips";
import type { TripRequest } from "@/types/domain";
import { daysBetween, formatDayMonth } from "@/utils/date";
import { getFullName } from "@/utils/user";

import { formatMoney, REPORT_STATUS_TONES, STATUS_TONES } from "../format";

/** Bilieto laukas: mažas užrašas ir reikšmė. */
function Field({
  label,
  value,
  mono = false,
  align = "left",
}: {
  label: string;
  value: string;
  mono?: boolean;
  align?: "left" | "right";
}) {
  return (
    <View
      className={
        align === "right" ? "flex-1 items-end gap-0.5" : "flex-1 gap-0.5"
      }
    >
      <Text className="font-display text-[12px] uppercase tracking-label text-ink-subtle">
        {label}
      </Text>
      <Text
        className={
          mono
            ? "font-mono text-[15px] text-ink"
            : "text-[15px] font-medium text-ink"
        }
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  );
}

/** Perforacijos linija su įpjovomis kraštuose — kaip nuplėšiamas talonas. */
function Perforation() {
  return (
    <View className="relative my-4 justify-center">
      <View className="border-t border-dashed border-surface-border" />
      <View className="absolute -left-[30px] h-5 w-5 rounded-full bg-surface-muted" />
      <View className="absolute -right-[30px] h-5 w-5 rounded-full bg-surface-muted" />
    </View>
  );
}

/** Komandiruotė kaip įlaipinimo talonas. */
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
  // Patvirtintai — ataskaitos eiga informatyvesnė už „Patvirtinta“
  const showReport = trip.status === "approved" && trip.reportStatus !== "open";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${trip.destination}, ${trip.country}, ${trip.startDate} – ${trip.endDate}`}
      onPress={onPress}
      className="rounded-2xl border border-surface-border bg-surface px-5 py-4 active:bg-brand-50"
    >
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-0.5">
          {showEmployee && (
            <Text className="text-[14px] font-semibold text-brand-500">
              {getFullName(trip.employee)}
            </Text>
          )}
          <Text
            className="font-display text-[30px] font-bold uppercase leading-8 tracking-wide text-ink"
            numberOfLines={1}
          >
            {trip.destination}
          </Text>
          <Text className="text-[14px] text-ink-muted" numberOfLines={1}>
            {trip.country} · {trip.purpose}
          </Text>
        </View>
        {showReport ? (
          <Badge
            label={REPORT_STATUS_LABELS[trip.reportStatus]}
            tone={REPORT_STATUS_TONES[trip.reportStatus]}
          />
        ) : (
          <Badge
            label={
              trip.status === "pending" && trip.firstApprovedBy
                ? "2 žingsnis"
                : TRIP_STATUS_LABELS[trip.status]
            }
            tone={STATUS_TONES[trip.status]}
          />
        )}
      </View>

      {/* Išvykimas → grįžimas */}
      <View className="mt-4 flex-row items-end">
        <View className="gap-0.5">
          <Text className="font-display text-[12px] uppercase tracking-label text-ink-subtle">
            Išvyksta
          </Text>
          <Text className="font-mono text-[20px] font-bold text-ink">
            {formatDayMonth(trip.startDate)}
          </Text>
        </View>
        <View className="flex-1 items-center px-3 pb-1.5">
          <Text className="font-mono text-[12px] text-ink-muted">
            {days} d.
          </Text>
          <View className="w-full flex-row items-center gap-1">
            <View className="flex-1 border-t border-dashed border-ink-subtle" />
            <Ionicons name="airplane" size={14} color="#0D2B4E" />
            <View className="flex-1 border-t border-dashed border-ink-subtle" />
          </View>
        </View>
        <View className="items-end gap-0.5">
          <Text className="font-display text-[12px] uppercase tracking-label text-ink-subtle">
            Grįžta
          </Text>
          <Text className="font-mono text-[20px] font-bold text-ink">
            {formatDayMonth(trip.endDate)}
          </Text>
        </View>
      </View>

      <Perforation />

      <Text className="mb-3 font-mono text-[12px] tracking-wider text-ink-subtle">
        Nr. {trip.regNumber}
      </Text>
      <View className="flex-row gap-4">
        <Field
          label="Transportas"
          value={formatTransports(trip.transports, trip.transportOther)}
        />
        <Field
          label="Planuota"
          value={
            trip.estimatedCost !== null ? formatMoney(trip.estimatedCost) : "—"
          }
          mono
          align="right"
        />
      </View>
    </Pressable>
  );
}
