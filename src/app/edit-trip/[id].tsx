import { useLocalSearchParams, useRouter } from "expo-router";
import { ActivityIndicator, View } from "react-native";

import { Screen } from "@/components/layout/Screen";
import { ScreenTitle } from "@/components/layout/ScreenTitle";
import { Alert, Button } from "@/components/ui";
import { TripRequestForm, useTrip } from "@/features/trips";

/** Laukiančio ar grąžinto prašymo taisymas ir pateikimas iš naujo (F-02). */
export default function EditTripScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { trip, error } = useTrip(id);

  const close = () =>
    router.canGoBack()
      ? router.back()
      : router.replace({ pathname: "/trip/[id]", params: { id } });

  return (
    <Screen>
      <ScreenTitle
        title="Taisyti prašymą"
        subtitle="Pataisytas prašymas vėl bus išsiųstas vadovui."
      />
      {error && <Alert message={error} />}
      {trip?.status === "returned" && trip.decisionComment && (
        <View className="mb-4">
          <Alert message={`Vadovo komentaras: „${trip.decisionComment}“`} />
        </View>
      )}
      {trip ? (
        trip.status === "pending" || trip.status === "returned" ? (
          <TripRequestForm trip={trip} onSubmitted={close} />
        ) : (
          <Alert message="Dėl šio prašymo jau priimtas sprendimas — jo taisyti nebegalima." />
        )
      ) : (
        !error && (
          <View className="items-center py-16">
            <ActivityIndicator color="#0D2B4E" />
          </View>
        )
      )}
      <Button
        title="Atšaukti"
        variant="ghost"
        onPress={close}
        className="mt-4"
      />
    </Screen>
  );
}
