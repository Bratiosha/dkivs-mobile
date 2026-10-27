import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/layout/EmptyState";
import { ScreenTitle } from "@/components/layout/ScreenTitle";
import { Alert } from "@/components/ui";
import { APPROVER_ROLES, TRIP_REVIEWER_ROLES } from "@/constants/roles";
import { useSession } from "@/features/auth";
import {
  TripCard,
  useApprovalTrips,
  type ApprovalFilter,
} from "@/features/trips";
import { cn } from "@/utils/cn";

const FILTERS: { value: ApprovalFilter; label: string }[] = [
  { value: "pending", label: "Laukia sprendimo" },
  { value: "decided", label: "Išspręsti" },
];

const EMPTY: Record<ApprovalFilter, { title: string; description: string }> = {
  pending: {
    title: "Nėra laukiančių prašymų",
    description:
      "Kai darbuotojai pateiks komandiruočių prašymus, jie atsiras čia.",
  },
  decided: {
    title: "Sprendimų dar nėra",
    description: "Čia matysite patvirtintus ir atmestus prašymus.",
  },
  approved: {
    title: "Patvirtintų komandiruočių nėra",
    description:
      "Čia matysite patvirtintas komandiruotes su darbuotojų išlaidomis ir kvitais.",
  },
};

/**
 * Vadovams ir admin — prašymų tvirtinimas; finansams — patvirtintų
 * komandiruočių išlaidų ir kvitų peržiūra.
 */
export default function ApprovalsScreen() {
  const router = useRouter();
  const { user, department, organization } = useSession();
  const canApprove = APPROVER_ROLES.includes(user.role);
  const [filter, setFilter] = useState<ApprovalFilter>(
    canApprove ? "pending" : "approved",
  );
  const { trips, error, refreshing, refresh } = useApprovalTrips(filter);

  // Apsauga ir nuo tiesioginio maršruto atidarymo
  if (!TRIP_REVIEWER_ROLES.includes(user.role))
    return <Redirect href="/home" />;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface-muted">
      <FlatList
        data={trips ?? []}
        keyExtractor={(trip) => trip.id}
        renderItem={({ item }) => (
          <TripCard
            trip={item}
            showEmployee
            onPress={() =>
              router.push({ pathname: "/trip/[id]", params: { id: item.id } })
            }
          />
        )}
        contentContainerClassName="flex-grow gap-3 px-6 py-6"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
        ListHeaderComponent={
          <View className="gap-4 pb-3">
            <ScreenTitle
              title={canApprove ? "Tvirtinimai" : "Išlaidos"}
              subtitle={
                user.role === "manager" ? department.name : organization.name
              }
            />
            {!canApprove && (
              <Text className="text-sm leading-5 text-ink-muted">
                Patvirtintos komandiruotės. Atidarykite, kad matytumėte
                darbuotojo išlaidas ir kvitų nuotraukas.
              </Text>
            )}
            <View className={cn("flex-row gap-2", !canApprove && "hidden")}>
              {FILTERS.map((f) => (
                <Pressable
                  key={f.value}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: filter === f.value }}
                  onPress={() => setFilter(f.value)}
                  className={cn(
                    "rounded-full border px-4 py-2.5",
                    filter === f.value
                      ? "border-brand-600 bg-brand-50"
                      : "border-surface-border bg-surface",
                  )}
                >
                  <Text
                    className={cn(
                      "text-sm font-medium",
                      filter === f.value ? "text-brand-700" : "text-ink",
                    )}
                  >
                    {f.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            {error && <Alert message={error} />}
          </View>
        }
        ListEmptyComponent={
          trips ? (
            <EmptyState
              icon={canApprove ? "checkmark-done-outline" : "receipt-outline"}
              title={EMPTY[filter].title}
              description={EMPTY[filter].description}
            />
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}
