import { useRouter } from "expo-router";
import { FlatList, RefreshControl, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/layout/EmptyState";
import { ScreenTitle } from "@/components/layout/ScreenTitle";
import { Alert, Button } from "@/components/ui";
import { TripCard, useMyTrips } from "@/features/trips";

export default function TripsScreen() {
  const router = useRouter();
  const { trips, error, refreshing, refresh } = useMyTrips();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface-muted">
      <FlatList
        data={trips ?? []}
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
            {error && <Alert message={error} />}
          </View>
        }
        ListEmptyComponent={
          trips ? (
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
