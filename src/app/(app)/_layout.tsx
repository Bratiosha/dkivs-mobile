import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";

import { APPROVER_ROLES, TRIP_REVIEWER_ROLES } from "@/constants/roles";
import { useSession } from "@/features/auth";

type IconName = keyof typeof Ionicons.glyphMap;

const tabIcon = (name: IconName) =>
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} size={size} color={color as string} />;
  };

export default function AppLayout() {
  const { user } = useSession();
  const canApprove = APPROVER_ROLES.includes(user.role);
  const canReview = TRIP_REVIEWER_ROLES.includes(user.role);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#2557D6",
        tabBarInactiveTintColor: "#94A3B8",
        tabBarStyle: { borderTopColor: "#E2E8F0" },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{ title: "Apžvalga", tabBarIcon: tabIcon("home-outline") }}
      />
      <Tabs.Screen
        name="trips"
        options={{
          title: "Komandiruotės",
          tabBarIcon: tabIcon("airplane-outline"),
        }}
      />
      <Tabs.Screen
        name="approvals"
        options={{
          // Vadovams — tvirtinimai, finansams — patvirtintų komandiruočių išlaidos
          title: canApprove ? "Tvirtinimai" : "Išlaidos",
          tabBarIcon: tabIcon(
            canApprove ? "checkmark-done-outline" : "receipt-outline",
          ),
          // Skirtukas matomas tik vadovams ir finansams (NFR-01: prieiga pagal vaidmenį)
          href: canReview ? undefined : null,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: "Profilis", tabBarIcon: tabIcon("person-outline") }}
      />
    </Tabs>
  );
}
