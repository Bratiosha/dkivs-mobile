import { useRouter } from "expo-router";

import { Screen } from "@/components/layout/Screen";
import { ScreenTitle } from "@/components/layout/ScreenTitle";
import { Button } from "@/components/ui";
import { TripRequestForm } from "@/features/trips";

/** Naujas komandiruotės prašymas (SR-01). */
export default function NewTripScreen() {
  const router = useRouter();

  const close = () =>
    router.canGoBack() ? router.back() : router.replace("/trips");

  return (
    <Screen>
      <ScreenTitle
        title="Naujas prašymas"
        subtitle="Prašymas bus išsiųstas jūsų padalinio vadovui."
      />
      {/* Sąrašas atsinaujina pats grįžus į Komandiruočių ekraną */}
      <TripRequestForm onSubmitted={close} />
      <Button
        title="Atšaukti"
        variant="ghost"
        onPress={close}
        className="mt-4"
      />
    </Screen>
  );
}
