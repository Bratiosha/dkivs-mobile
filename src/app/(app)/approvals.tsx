import { Ionicons } from "@expo/vector-icons";
import { Redirect, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { Text } from "@/components/ui/Text";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/layout/EmptyState";
import { ScreenTitle } from "@/components/layout/ScreenTitle";
import { Alert } from "@/components/ui";
import { APPROVER_ROLES, TRIP_REVIEWER_ROLES } from "@/constants/roles";
import { useSession } from "@/features/auth";
import {
  EMPTY_SEARCH,
  filterTrips,
  isSearchActive,
  TripCard,
  TripFilters,
  useApprovalRoute,
  useApprovalTrips,
  type ApprovalFilter,
  type TripSearch,
} from "@/features/trips";
import { cn } from "@/utils/cn";

const APPROVER_FILTERS: { value: ApprovalFilter; label: string }[] = [
  { value: "pending", label: "Laukia sprendimo" },
  { value: "decided", label: "Išspręsti" },
];

const SECOND_STEP_FILTER: { value: ApprovalFilter; label: string } = {
  value: "second_step",
  label: "2 žingsnis",
};

const FINANCE_FILTERS: { value: ApprovalFilter; label: string }[] = [
  { value: "report_submitted", label: "Laukia patikrinimo" },
  { value: "report_verified", label: "Laukia apmokėjimo" },
  { value: "approved", label: "Visos" },
];

const EMPTY: Record<ApprovalFilter, { title: string; description: string }> = {
  second_step: {
    title: "Nėra laukiančių antro patvirtinimo",
    description:
      "Čia atsiras prašymai, kuriuos patvirtino vadovas, bet pagal įmonės maršrutą reikia ir jūsų sprendimo.",
  },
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
  report_submitted: {
    title: "Nėra ataskaitų patikrinimui",
    description: "Kai darbuotojai pateiks išlaidų ataskaitas, jos atsiras čia.",
  },
  report_verified: {
    title: "Nėra laukiančių apmokėjimo",
    description: "Čia matysite patikrintas, bet dar neapmokėtas ataskaitas.",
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
  const route = useApprovalRoute(organization.id);
  // Antro žingsnio tvirtintojas buhalteris — jam papildomas skirtukas (F-15)
  const filters = canApprove
    ? APPROVER_FILTERS
    : route.threshold !== null && route.secondApproverRole === "finance"
      ? [SECOND_STEP_FILTER, ...FINANCE_FILTERS]
      : FINANCE_FILTERS;
  const [filter, setFilter] = useState<ApprovalFilter>(filters[0].value);
  const { trips, error, refreshing, refresh } = useApprovalTrips(filter);
  const [search, setSearch] = useState<TripSearch>(EMPTY_SEARCH);
  const shown = useMemo(
    () => (trips ? filterTrips(trips, search) : []),
    [trips, search],
  );
  const searching = isSearchActive(search);

  // Apsauga ir nuo tiesioginio maršruto atidarymo
  if (!TRIP_REVIEWER_ROLES.includes(user.role))
    return <Redirect href="/home" />;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface-muted">
      <FlatList
        data={shown}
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
            <View className="flex-row items-start justify-between gap-3">
              <View className="flex-1">
                <ScreenTitle
                  title={canApprove ? "Tvirtinimai" : "Išlaidos"}
                  subtitle={
                    user.role === "manager"
                      ? department.name
                      : organization.name
                  }
                />
              </View>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Ataskaitos"
                onPress={() => router.push("/reports")}
                className="mt-1.5 flex-row items-center gap-1.5 rounded-lg border border-brand-600 px-3 py-2 active:bg-brand-50"
              >
                <Ionicons name="bar-chart-outline" size={16} color="#0D2B4E" />
                <Text className="font-display text-[15px] uppercase tracking-label text-brand-600">
                  Ataskaitos
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Archyvas"
                onPress={() => router.push("/archive")}
                className="mt-1.5 h-[38px] w-[38px] items-center justify-center rounded-lg border border-brand-600 active:bg-brand-50"
              >
                <Ionicons name="archive-outline" size={17} color="#0D2B4E" />
              </Pressable>
            </View>
            {!canApprove && (
              <Text className="text-sm leading-5 text-ink-muted">
                Darbuotojų išlaidų ataskaitos. Atidarykite, kad matytumėte
                išlaidas, kvitų nuotraukas ir pažymėtumėte patikrinta ar
                apmokėta.
              </Text>
            )}
            <View className="flex-row flex-wrap gap-2">
              {filters.map((f) => (
                <Pressable
                  key={f.value}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: filter === f.value }}
                  onPress={() => {
                    setFilter(f.value);
                    // Būsenos filtras galioja tik „Išspręsti“ skirtuke
                    setSearch((s) => ({ ...s, status: null }));
                  }}
                  className={cn(
                    "rounded-lg border px-3.5 py-2",
                    filter === f.value
                      ? "border-brand-600 bg-brand-600"
                      : "border-surface-border bg-surface",
                  )}
                >
                  <Text
                    className={cn(
                      "font-display text-[15px] uppercase tracking-label",
                      filter === f.value ? "text-white" : "text-ink-muted",
                    )}
                  >
                    {f.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TripFilters
              value={search}
              onChange={setSearch}
              showStatus={filter === "decided"}
              placeholder="Ieškoti: darbuotojas, nr., miestas…"
              resultCount={shown.length}
            />
            {error && <Alert message={error} />}
          </View>
        }
        ListEmptyComponent={
          trips && searching ? (
            <EmptyState
              icon="search-outline"
              title="Nieko nerasta"
              description="Pakeiskite paieškos žodžius ar filtrus."
            />
          ) : trips ? (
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
