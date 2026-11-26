import { Ionicons } from "@expo/vector-icons";
import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScreenTitle } from "@/components/layout/ScreenTitle";
import { Alert, Button, Card, TextField } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { useSession } from "@/features/auth";
import {
  DepartmentCard,
  employeesApi,
  useDepartments,
} from "@/features/employees";
import { ArchivePolicyEditor } from "@/features/archive";
import { TripLimitEditor } from "@/features/budgets";
import { ReportDeadlineEditor } from "@/features/deadlines";
import { ApprovalRouteEditor } from "@/features/trips";
import { getErrorMessage } from "@/lib/errors";

/** Padalinių valdymas (F-18) — tik administratoriui. */
export default function DepartmentsScreen() {
  const router = useRouter();
  const { user, organization } = useSession();
  const { departments, error, reload } = useDepartments();
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  if (user.role !== "admin") return <Redirect href="/home" />;

  const back = () =>
    router.canGoBack() ? router.back() : router.replace("/profile");

  const create = async () => {
    setCreating(true);
    setCreateError(null);
    try {
      await employeesApi.createDepartment(name);
      setName("");
      await reload();
    } catch (e) {
      setCreateError(getErrorMessage(e));
    } finally {
      setCreating(false);
    }
  };

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface-muted">
      <ScrollView
        contentContainerClassName="flex-grow gap-5 px-6 py-6"
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          accessibilityRole="button"
          onPress={back}
          hitSlop={12}
          className="flex-row items-center gap-1 self-start"
        >
          <Ionicons name="chevron-back" size={20} color="#0D2B4E" />
          <Text className="text-base font-medium text-brand-600">Atgal</Text>
        </Pressable>

        <ScreenTitle title="Padaliniai" subtitle={organization.name} />

        <TripLimitEditor organizationId={organization.id} />
        <ReportDeadlineEditor organizationId={organization.id} />
        <ApprovalRouteEditor organizationId={organization.id} />
        <ArchivePolicyEditor organizationId={organization.id} />

        <Card className="gap-3">
          <TextField
            label="Naujas padalinys"
            placeholder="pvz. Pardavimai"
            value={name}
            onChangeText={setName}
            maxLength={80}
            returnKeyType="done"
            onSubmitEditing={() => name.trim().length >= 2 && create()}
          />
          {createError && <Alert message={createError} />}
          <Button
            title="Sukurti padalinį"
            loading={creating}
            disabled={name.trim().length < 2}
            onPress={create}
          />
        </Card>

        {error && <Alert message={error} />}

        {!departments
          ? !error && (
              <View className="items-center py-10">
                <ActivityIndicator color="#0D2B4E" />
              </View>
            )
          : departments.map((d) => (
              <DepartmentCard key={d.id} department={d} onChanged={reload} />
            ))}

        <Text className="text-sm leading-5 text-ink-muted">
          Darbuotoją į kitą padalinį perkelsite Darbuotojų sąraše. Padalinį
          galima pašalinti tik tada, kai jame nebėra darbuotojų ir
          komandiruočių.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
