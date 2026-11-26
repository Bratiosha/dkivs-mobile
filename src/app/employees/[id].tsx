import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ActivityIndicator, Pressable, View } from "react-native";
import { Text } from "@/components/ui/Text";

import { Screen } from "@/components/layout/Screen";
import { Alert, Avatar, Badge, Card } from "@/components/ui";
import { ROLE_LABELS, USER_STATUS_LABELS } from "@/constants/roles";
import { useSession } from "@/features/auth";
import {
  EditEmployeeForm,
  ResetPasswordCard,
  useEmployee,
  type Employee,
} from "@/features/employees";
import { getFullName, getInitials } from "@/utils/user";

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View className="gap-0.5">
      <Text className="text-xs text-ink-muted">{label}</Text>
      <Text selectable className="text-base text-ink">
        {value}
      </Text>
    </View>
  );
}

function EmployeeHeader({ employee }: { employee: Employee }) {
  return (
    <View className="gap-4">
      <View className="items-center gap-3">
        <Avatar initials={getInitials(employee)} size="lg" />
        <View className="items-center gap-1">
          <Text className="text-xl font-bold text-ink">
            {getFullName(employee)}
          </Text>
          <Text className="text-sm text-ink-muted">{employee.position}</Text>
        </View>
        <View className="flex-row gap-2">
          <Badge label={ROLE_LABELS[employee.role]} />
          <Badge
            label={USER_STATUS_LABELS[employee.status]}
            tone={employee.status === "disabled" ? "danger" : "success"}
          />
        </View>
      </View>
      <Card className="gap-4">
        <Field label="El. paštas" value={employee.email} />
        <Field label="Padalinys" value={employee.departmentName} />
        {employee.mustChangePassword && (
          <Field
            label="Slaptažodis"
            value="Laikinas — darbuotojas dar nepasikeitė"
          />
        )}
      </Card>
    </View>
  );
}

/** Darbuotojo kortelė: admin keičia duomenis, admin / vadovas atkuria slaptažodį. */
export default function EmployeeScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useSession();
  const { employee, error, reload } = useEmployee(id);

  const back = () =>
    router.canGoBack() ? router.back() : router.replace("/employees");

  // Tokias pačias taisykles tikrina serveris
  const isSelf = employee?.id === user.id;
  const canEdit = user.role === "admin" && !isSelf;
  const canResetPassword =
    !!employee &&
    !isSelf &&
    (user.role === "admin" ||
      (user.role === "manager" &&
        employee.departmentId === user.departmentId &&
        employee.role === "employee"));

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

      {employee ? (
        <>
          <EmployeeHeader employee={employee} />
          {isSelf && (
            <Alert
              tone="info"
              message="Tai jūsų paskyra. Savo rolės ir būsenos keisti negalite; slaptažodį pasikeisite Profilyje."
            />
          )}
          {canEdit && <EditEmployeeForm employee={employee} onSaved={reload} />}
          {canResetPassword && (
            <ResetPasswordCard employee={employee} onReset={reload} />
          )}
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
