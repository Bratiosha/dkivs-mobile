import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { formatDateTime } from "@/features/trips/format";

import type { AuditEvent } from "../types";

/** Įvykių laiko juosta: kas, kada, ką pakeitė. */
export function AuditTimeline({ events }: { events: AuditEvent[] }) {
  return (
    <View>
      {events.map((event, i) => {
        const last = i === events.length - 1;
        return (
          <View key={event.entry.id} className="flex-row gap-3">
            <View className="items-center" style={{ width: 12 }}>
              <View
                className={
                  event.version !== null
                    ? "mt-1.5 h-3 w-3 rounded-full bg-brand-600"
                    : "mt-1.5 h-3 w-3 rounded-full border-2 border-brand-200 bg-surface"
                }
              />
              {!last && <View className="w-px flex-1 bg-surface-border" />}
            </View>
            <View className={last ? "flex-1 gap-1" : "flex-1 gap-1 pb-5"}>
              <View className="flex-row flex-wrap items-center gap-2">
                <Text className="text-base font-semibold text-ink">
                  {event.title}
                </Text>
                {event.version !== null && (
                  <View className="rounded bg-brand-50 px-1.5 py-0.5">
                    <Text className="font-mono text-[11px] text-brand-600">
                      v{event.version}
                    </Text>
                  </View>
                )}
              </View>
              <Text className="font-mono text-[12px] text-ink-subtle">
                {formatDateTime(event.entry.createdAt)} ·{" "}
                {event.entry.actorName ?? "Sistema"}
              </Text>
              {event.changes.map((change) => (
                <Text key={change} className="text-sm leading-5 text-ink-muted">
                  {change}
                </Text>
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}
