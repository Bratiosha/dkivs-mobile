import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ActivityIndicator, Pressable, View } from "react-native";
import { Text } from "@/components/ui/Text";

import { Screen } from "@/components/layout/Screen";
import { Alert } from "@/components/ui";
import { TripArchiveCard } from "@/features/archive";
import { TripAttachments } from "@/features/attachments";
import { TripHistory } from "@/features/audit";
import { useSession } from "@/features/auth";
import { TripBudgetCard } from "@/features/budgets";
import { ReportDeadlineBanner } from "@/features/deadlines";
import { TripDocumentsCard } from "@/features/documents";
import { TRIP_REVIEWER_ROLES } from "@/constants/roles";
import {
  TripActions,
  TripDetails,
  TripExpenses,
  useTrip,
} from "@/features/trips";

/** Prašymo peržiūra: visa informacija ir veiksmai (tvirtinti / atmesti / atšaukti). */
export default function TripScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { trip, error, reload } = useTrip(id);
  const { user } = useSession();

  const back = () =>
    router.canGoBack() ? router.back() : router.replace("/trips");

  return (
    <Screen contentClassName="gap-5">
      <Pressable
        accessibilityRole="button"
        onPress={back}
        hitSlop={12}
        className="flex-row items-center gap-1 self-start"
      >
        <Ionicons name="chevron-back" size={20} color="#0D2B4E" />
        <Text className="text-base font-medium text-brand-600">Atgal</Text>
      </Pressable>

      {error && <Alert message={error} />}

      {trip ? (
        <>
          <TripDetails trip={trip} />
          {/* Biudžeto įspėjimai tvirtinančiam (F-03) */}
          {TRIP_REVIEWER_ROLES.includes(user.role) &&
            trip.employee.id !== user.id &&
            trip.status !== "rejected" &&
            trip.status !== "cancelled" && <TripBudgetCard trip={trip} />}
          <TripActions trip={trip} onChanged={reload} />
          {/* Išlaidas galima pildyti tik patvirtintai komandiruotei */}
          <ReportDeadlineBanner
            trip={trip}
            own={trip.employee.id === user.id}
          />
          {trip.status === "approved" && (
            <TripExpenses trip={trip} onChanged={reload} />
          )}
          {trip.status === "approved" && <TripDocumentsCard trip={trip} />}
          <TripAttachments trip={trip} />
          <TripArchiveCard trip={trip} onChanged={reload} />
          <TripHistory trip={trip} />
        </>
      ) : (
        !error && (
          <View className="flex-1 items-center justify-center py-16">
            <ActivityIndicator color="#0D2B4E" />
          </View>
        )
      )}
    </Screen>
  );
}
