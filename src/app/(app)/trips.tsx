import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/layout/EmptyState";
import { ScreenTitle } from "@/components/layout/ScreenTitle";
import { Alert, Button } from "@/components/ui";
import {
  EMPTY_SEARCH,
  filterTrips,
  isSearchActive,
  TripCard,
  TripFilters,
  useMyTrips,
  type TripSearch,
} from "@/features/trips";

export default function TripsScreen() {
  const router = useRouter();
  const { trips, error, refreshing, refresh } = useMyTrips();
  const [search, setSearch] = useState<TripSearch>(EMPTY_SEARCH);
  const shown = useMemo(
    () => (trips ? filterTrips(trips, search) : []),
    [trips, search],
  );
  const searching = isSearchActive(search);

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface-muted">
      <FlatList
        data={shown}
        keyExtractor={(trip) => trip.id}
        renderItem={({ item }) => (
          <TripCard
            trip={item}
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
              title="Komandiruotės"
              subtitle="Jūsų prašymai ir jų būsenos"
            />
            <Button
              title="Naujas prašymas"
              onPress={() => router.push("/new-trip")}
            />
            <Button
              title="Archyvas"
              variant="ghost"
              onPress={() => router.push("/archive")}
            />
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
          trips && searching ? (
            <EmptyState
              icon="search-outline"
              title="Nieko nerasta"
              description="Pakeiskite paieškos žodžius ar filtrus."
            />
          ) : trips ? (
            <EmptyState
              icon="airplane-outline"
              title="Prašymų dar nėra"
              description="Pateikite komandiruotės prašymą — jį matys jūsų vadovas."
            />
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}
