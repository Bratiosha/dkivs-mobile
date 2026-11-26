import { Ionicons } from "@expo/vector-icons";
import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/layout/EmptyState";
import { ScreenTitle } from "@/components/layout/ScreenTitle";
import { Alert, Card } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import {
  AuditTimeline,
  useOrganizationLog,
  type AuditEntityType,
} from "@/features/audit";
import { useSession } from "@/features/auth";
import { cn } from "@/utils/cn";

const FILTERS: { value: AuditEntityType | null; label: string }[] = [
  { value: null, label: "Visi" },
  { value: "trip_request", label: "Prašymai" },
  { value: "trip_expense", label: "Išlaidos" },
  { value: "employee", label: "Darbuotojai" },
  { value: "department", label: "Padaliniai" },
];

/** Įmonės veiksmų žurnalas (F-12) — tik administratoriui. */
export default function AuditLogScreen() {
  const router = useRouter();
  const { user, organization } = useSession();
  const [filter, setFilter] = useState<AuditEntityType | null>(null);
  const { events, error, refreshing, refresh } = useOrganizationLog(filter);

  if (user.role !== "admin") return <Redirect href="/home" />;

  const back = () =>
    router.canGoBack() ? router.back() : router.replace("/profile");

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface-muted">
      <ScrollView
        contentContainerClassName="flex-grow gap-5 px-6 py-6"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        <Pressable
          accessibilityRole="button"
          onPress={back}
          hitSlop={12}
          className="flex-row items-center gap-1 self-start"
        >
          <Ionicons name="chevron-back" size={20} color="#0D2B4E" />
          <Text className="text-base font-medium text-brand-600">Atgal</Text>
        </Pressable>

        <ScreenTitle
          title="Veiksmų žurnalas"
          subtitle={`${organization.name} · paskutiniai 100 įrašų`}
        />

        <View className="-mt-3 flex-row flex-wrap gap-2">
          {FILTERS.map((f) => (
            <Pressable
              key={f.label}
              accessibilityRole="tab"
              accessibilityState={{ selected: filter === f.value }}
              onPress={() => setFilter(f.value)}
              className={cn(
                "rounded-lg border px-3.5 py-2",
                filter === f.value
                  ? "border-brand-600 bg-brand-600"
                  : "border-surface-border bg-surface",
              )}
            >
              <Text
                className={cn(
                  "text-sm font-medium",
                  filter === f.value ? "text-white" : "text-ink",
                )}
              >
                {f.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {error && <Alert message={error} />}

        {!events ? (
          !error && (
            <View className="items-center py-16">
              <ActivityIndicator color="#0D2B4E" />
            </View>
          )
        ) : events.length === 0 ? (
          <EmptyState
            icon="time-outline"
            title="Įrašų nėra"
            description="Čia matysite visus komandiruočių, išlaidų ir darbuotojų pakeitimus."
          />
        ) : (
          <Card>
            <AuditTimeline events={events} />
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
