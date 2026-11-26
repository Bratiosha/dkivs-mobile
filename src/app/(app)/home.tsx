import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { Text } from "@/components/ui/Text";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/layout/EmptyState";
import { Alert, Button, Card } from "@/components/ui";
import { APPROVER_ROLES, TRIP_REVIEWER_ROLES } from "@/constants/roles";
import { useSession } from "@/features/auth";
import { StatTile, WelcomeCard } from "@/features/dashboard";
import { NotificationBell } from "@/features/notifications";
import {
  formatMoney,
  TripCard,
  useApprovalTrips,
  useMyExpenseTotal,
  useMyTrips,
} from "@/features/trips";
import { todayIso } from "@/utils/date";
import React from "react";

export default function DashboardScreen() {
  const router = useRouter();
  const session = useSession();
  const canApprove = APPROVER_ROLES.includes(session.user.role);
  const canSeeReports = TRIP_REVIEWER_ROLES.includes(session.user.role);

  const myTrips = useMyTrips();
  const expenses = useMyExpenseTotal();
  // Darbuotojui sąrašas tuščias (RLS) — rodoma tik vadovams / admin
  const approvals = useApprovalTrips("pending");

  const today = todayIso();
  const trips = myTrips.trips ?? [];
  const active = trips.filter(
    (t) => t.status === "approved" && t.endDate >= today,
  );
  const pending = trips.filter((t) => t.status === "pending");
  // Artimiausios: patvirtintos ar laukiančios, dar nepasibaigusios
  const upcoming = trips
    .filter(
      (t) =>
        (t.status === "approved" ||
          t.status === "pending" ||
          t.status === "returned") &&
        t.endDate >= today,
    )
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(0, 3);
  const waitingForMe = approvals.trips?.length ?? 0;

  const refreshing =
    myTrips.refreshing || expenses.refreshing || approvals.refreshing;
  const refresh = () => {
    myTrips.refresh();
    expenses.refresh();
    approvals.refresh();
  };
  const error = myTrips.error ?? expenses.error;

  const openTrip = (id: string) =>
    router.push({ pathname: "/trip/[id]", params: { id } });

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface-muted">
      <ScrollView
        contentContainerClassName="flex-grow gap-5 px-6 py-6"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        <WelcomeCard session={session} action={<NotificationBell light />} />
        {error && <Alert message={error} />}

        <View className="flex-row gap-3">
          <StatTile label="Aktyvios" value={String(active.length)} />
          <StatTile label="Laukia sprendimo" value={String(pending.length)} />
          <StatTile
            label="Išlaidos"
            value={expenses.total === null ? "–" : formatMoney(expenses.total)}
          />
        </View>

        {canApprove && waitingForMe > 0 && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/approvals")}
            className="flex-row items-center gap-3 rounded-2xl bg-brand-50 p-5 active:opacity-80"
          >
            <Ionicons name="checkmark-done-outline" size={24} color="#081E38" />
            <Text className="flex-1 text-base font-semibold text-brand-700">
              Jūsų sprendimo laukia prašymų: {waitingForMe}
            </Text>
            <Ionicons name="chevron-forward" size={20} color="#081E38" />
          </Pressable>
        )}

        {canSeeReports && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/reports")}
            className="flex-row items-center gap-3 rounded-2xl border border-surface-border bg-surface p-5 active:bg-brand-50"
          >
            <Ionicons name="bar-chart-outline" size={24} color="#0D2B4E" />
            <View className="flex-1 gap-0.5">
              <Text className="font-display text-lg uppercase tracking-wide text-ink">
                Ataskaitos
              </Text>
              <Text className="text-sm text-ink-muted">
                Išlaidos pagal padalinį, šalį ir mėnesį, planas ir faktas,
                eksportas į Excel
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#8C96A5" />
          </Pressable>
        )}

        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <Text className="font-display text-xl uppercase tracking-wide text-ink">
              Artimiausios komandiruotės
            </Text>
            {trips.length > 0 && (
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push("/trips")}
                hitSlop={8}
              >
                <Text className="text-sm font-semibold text-brand-600">
                  Visos
                </Text>
              </Pressable>
            )}
          </View>

          {upcoming.map((trip) => (
            <TripCard
              key={trip.id}
              trip={trip}
              onPress={() => openTrip(trip.id)}
            />
          ))}

          {myTrips.trips && upcoming.length === 0 && (
            <Card className="h-64 gap-4 p-2">
              <EmptyState
                icon="airplane-outline"
                title="Artimiausių komandiruočių nėra"
                description="Pateikite prašymą - patvirtintą komandiruotę matysite čia."
              />
              <Button
                title="Naujas prašymas"
                onPress={() => router.push("/new-trip")}
              />
            </Card>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
