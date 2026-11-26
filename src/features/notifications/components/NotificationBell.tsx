import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";

import { useUnreadCount } from "../store";

/** Varpelis su neperskaitytų skaičiumi → pranešimų sąrašas. */
export function NotificationBell({ light = false }: { light?: boolean }) {
  const router = useRouter();
  const unread = useUnreadCount();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        unread > 0 ? `Pranešimai, neperskaityta: ${unread}` : "Pranešimai"
      }
      hitSlop={10}
      onPress={() => router.push("/notifications")}
      className="h-9 w-9 items-center justify-center"
    >
      <Ionicons
        name={unread > 0 ? "notifications" : "notifications-outline"}
        size={22}
        color={light ? "#FFFFFF" : "#0D2B4E"}
      />
      {unread > 0 && (
        <View
          className="absolute items-center justify-center rounded-full bg-signal px-1"
          style={{ top: 0, right: 0, minWidth: 18, height: 18 }}
        >
          <Text className="font-mono text-[11px] font-bold text-brand-700">
            {unread > 99 ? "99+" : unread}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
