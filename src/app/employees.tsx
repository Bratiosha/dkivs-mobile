import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { Text } from "@/components/ui/Text";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/layout/EmptyState";
import { ScreenTitle } from "@/components/layout/ScreenTitle";
import { Alert, Button } from "@/components/ui";
import { useSession } from "@/features/auth";
import { EmployeeListItem, useEmployees } from "@/features/employees";

/** Darbuotojų sąrašas: admin — visa įmonė, vadovas — savo padalinys. */
export default function EmployeesScreen() {
  const router = useRouter();
  const { user, organization, department } = useSession();
  const isAdmin = user.role === "admin";
  const { employees, error, refreshing, refresh } = useEmployees();

  const back = () =>
    router.canGoBack() ? router.back() : router.replace("/profile");

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface-muted">
      <FlatList
        data={employees ?? []}
        keyExtractor={(e) => e.id}
        renderItem={({ item }) => (
          <EmployeeListItem
            employee={item}
            showDepartment={isAdmin}
            onPress={() =>
              router.push({
                pathname: "/employees/[id]",
                params: { id: item.id },
              })
            }
          />
        )}
        contentContainerClassName="flex-grow gap-3 px-6 py-6"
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
            <ScreenTitle
              title="Darbuotojai"
              subtitle={isAdmin ? organization.name : department.name}
            />
            <Button
              title="Naujas darbuotojas"
              onPress={() => router.push("/new-employee")}
            />
            {error && <Alert message={error} />}
          </View>
        }
        ListEmptyComponent={
          employees ? (
            <EmptyState
              icon="people-outline"
              title="Darbuotojų nėra"
              description="Sukurkite pirmą darbuotoją mygtuku viršuje."
            />
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}
