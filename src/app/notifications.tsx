import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/layout/EmptyState";
import { ScreenTitle } from "@/components/layout/ScreenTitle";
import { Alert } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import {
  useNotificationsStore,
  useUnreadCount,
  type AppNotification,
} from "@/features/notifications";
import { formatDateTime } from "@/features/trips/format";
import { cn } from "@/utils/cn";

/** Pranešimų sąrašas (F-09). */
export default function NotificationsScreen() {
  const router = useRouter();
  const { items, error, load, markRead } = useNotificationsStore();
  const unread = useUnreadCount();
  const [refreshing, setRefreshing] = useState(false);

  const back = () =>
    router.canGoBack() ? router.back() : router.replace("/home");

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const open = (n: AppNotification) => {
    if (!n.readAt) markRead([n.id]);
    if (n.tripId)
      router.push({ pathname: "/trip/[id]", params: { id: n.tripId } });
  };

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface-muted">
      <FlatList
        data={items ?? []}
        keyExtractor={(n) => n.id}
        contentContainerClassName="flex-grow gap-2 px-6 py-6"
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
            <View className="flex-row items-end justify-between gap-3">
              <View className="flex-1">
                <ScreenTitle
                  title="Pranešimai"
                  subtitle={
                    unread > 0
                      ? `Neperskaityta: ${unread}`
                      : "Viskas perskaityta"
                  }
                />
              </View>
              {unread > 0 && (
                <Pressable
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => markRead(null)}
                  className="pb-1"
                >
                  <Text className="text-[14px] font-medium text-brand-500">
                    Pažymėti visus
                  </Text>
                </Pressable>
              )}
            </View>
            {error && <Alert message={error} />}
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => open(item)}
            className={cn(
              "flex-row gap-3 rounded-xl border px-4 py-3.5 active:bg-brand-50",
              item.readAt
                ? "border-surface-border bg-surface"
                : "border-brand-200 bg-brand-50",
            )}
          >
            <View
              className={cn(
                "mt-1.5 h-2.5 w-2.5 rounded-full",
                item.readAt ? "bg-transparent" : "bg-signal",
              )}
            />
            <View className="flex-1 gap-0.5">
              <Text
                className={cn(
                  "text-base text-ink",
                  item.readAt ? "font-medium" : "font-bold",
                )}
              >
                {item.title}
              </Text>
              {item.body !== "" && (
                <Text className="text-sm leading-5 text-ink-muted">
                  {item.body}
                </Text>
              )}
              <Text className="mt-0.5 font-mono text-[12px] text-ink-subtle">
                {formatDateTime(item.createdAt)}
              </Text>
            </View>
            {item.tripId && (
              <Ionicons
                name="chevron-forward"
                size={18}
                color="#8C96A5"
                style={{ alignSelf: "center" }}
              />
            )}
          </Pressable>
        )}
        ListEmptyComponent={
          items ? (
            <EmptyState
              icon="notifications-outline"
              title="Pranešimų nėra"
              description="Čia matysite sprendimus dėl prašymų, ataskaitų būsenas ir priminimus."
            />
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}
