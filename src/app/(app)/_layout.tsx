import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { View, type ColorValue } from "react-native";

import { FONTS } from "@/constants/fonts";
import { APPROVER_ROLES, TRIP_REVIEWER_ROLES } from "@/constants/roles";
import { useSession } from "@/features/auth";
import { useNotificationsSync } from "@/features/notifications";

type IconName = keyof typeof Ionicons.glyphMap;

// Aktyvus skirtukas — gintarinis brūkšnys viršuje, kaip švieslentėje
const tabIcon = (name: IconName) =>
  function TabIcon({
    color,
    size,
    focused,
  }: {
    color: ColorValue;
    size: number;
    focused: boolean;
  }) {
    return (
      <View className="items-center">
        <View
          className={
            focused
              ? "mb-1.5 h-[3px] w-7 rounded-full bg-signal"
              : "mb-1.5 h-[3px] w-7"
          }
        />
        <Ionicons name={name} size={size - 2} color={color as string} />
      </View>
    );
  };

export default function AppLayout() {
  const { user } = useSession();
  const canApprove = APPROVER_ROLES.includes(user.role);
  const canReview = TRIP_REVIEWER_ROLES.includes(user.role);
  useNotificationsSync(user.id);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#0D2B4E",
        tabBarInactiveTintColor: "#8C96A5",
        tabBarStyle: { borderTopColor: "#D8DDE5" },
        tabBarLabelStyle: {
          fontFamily: FONTS.display,
          fontSize: 12,
          letterSpacing: 0.6,
          textTransform: "uppercase",
        },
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
