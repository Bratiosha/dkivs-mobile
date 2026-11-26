import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/layout/EmptyState";
import { ScreenTitle } from "@/components/layout/ScreenTitle";
import { Alert } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { TRIP_REVIEWER_ROLES } from "@/constants/roles";
import { retainUntil, useArchivePolicy } from "@/features/archive";
import { useSession } from "@/features/auth";
import {
  EMPTY_SEARCH,
  filterTrips,
  isSearchActive,
  TripCard,
  TripFilters,
  useArchivedTrips,
  type TripSearch,
} from "@/features/trips";
import { todayIso } from "@/utils/date";

/** Archyvuotos komandiruotės (F-22). */
export default function ArchiveScreen() {
  const router = useRouter();
  const { user, organization } = useSession();
  const { trips, error, refreshing, refresh } = useArchivedTrips();
  const policy = useArchivePolicy(organization.id);
  const [search, setSearch] = useState<TripSearch>(EMPTY_SEARCH);
  const isReviewer = TRIP_REVIEWER_ROLES.includes(user.role);

  const shown = useMemo(
    () => (trips ? filterTrips(trips, search) : []),
    [trips, search],
  );
  const today = todayIso();
  const expired = (trips ?? []).filter(
    (t) => retainUntil(t.endDate, policy.retentionYears) < today,
  ).length;

  const back = () =>
    router.canGoBack() ? router.back() : router.replace("/trips");

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface-muted">
      <FlatList
        data={shown}
        keyExtractor={(t) => t.id}
        renderItem={({ item }) => (
          <TripCard
            trip={item}
            showEmployee={isReviewer}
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
            <Pressable
              accessibilityRole="button"
              onPress={back}
              hitSlop={12}
              className="flex-row items-center gap-1 self-start"
            >
              <Ionicons name="chevron-back" size={20} color="#0D2B4E" />
              <Text className="text-base font-medium text-brand-600">
                Atgal
              </Text>
            </Pressable>
            <ScreenTitle
              title="Archyvas"
              subtitle={`Užbaigtos komandiruotės · saugoma ${policy.retentionYears} m.`}
            />
            {user.role === "admin" && expired > 0 && (
              <Alert
                tone="warning"
                message={`Suėjęs saugojimo terminas: ${expired}. Atidarę komandiruotę galite ją sunaikinti.`}
              />
            )}
            {trips && trips.length > 0 && (
              <TripFilters
                value={search}
                onChange={setSearch}
                resultCount={shown.length}
              />
            )}
            {error && <Alert message={error} />}
          </View>
        }
        ListEmptyComponent={
          trips ? (
            <EmptyState
              icon="archive-outline"
              title={
                isSearchActive(search) ? "Nieko nerasta" : "Archyvas tuščias"
              }
              description={
                isSearchActive(search)
                  ? "Pakeiskite paieškos žodžius ar filtrus."
                  : `Užbaigtos komandiruotės čia atsiras po ${policy.archiveAfterDays} d.`
              }
            />
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}
