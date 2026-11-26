import { ActivityIndicator, View } from "react-native";

import { Alert, Card } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import type { TripRequest } from "@/types/domain";

import { useTripHistory } from "../hooks/useAuditLog";
import { AuditTimeline } from "./AuditTimeline";

/** „Istorija“ skiltis komandiruotės ekrane. */
export function TripHistory({ trip }: { trip: TripRequest }) {
  const { events, error } = useTripHistory(trip.id, trip);
  const versions = events?.filter((e) => e.version !== null).length ?? 0;

  return (
    <View className="gap-2">
      <Text className="font-display text-[13px] uppercase tracking-label text-ink-muted">
        Istorija{versions > 1 ? ` · ${versions} versijos` : ""}
      </Text>
      <Card>
        {error ? (
          <Alert message={error} />
        ) : !events ? (
          <ActivityIndicator color="#0D2B4E" />
        ) : events.length === 0 ? (
          <Text className="text-sm text-ink-muted">
            Istorija pradedama kaupti nuo šios funkcijos įdiegimo.
          </Text>
        ) : (
          <AuditTimeline events={events} />
        )}
      </Card>
    </View>
  );
}
