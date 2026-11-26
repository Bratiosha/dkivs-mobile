import { Ionicons } from "@expo/vector-icons";
import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/Text";

import { Avatar, Badge } from "@/components/ui";
import { ROLE_LABELS, USER_STATUS_LABELS } from "@/constants/roles";
import { getFullName, getInitials } from "@/utils/user";

import type { Employee } from "../types";

export function EmployeeListItem({
  employee,
  showDepartment,
  onPress,
}: {
  employee: Employee;
  /** Admin sąraše rodomas padalinys */
  showDepartment: boolean;
  onPress: () => void;
}) {
  const disabled = employee.status === "disabled";

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row items-center gap-3 rounded-2xl border border-surface-border bg-surface p-4 active:bg-surface-muted"
    >
      <Avatar initials={getInitials(employee)} />
      <View className="flex-1 gap-1">
        <Text
          className={
            disabled
              ? "text-base font-semibold text-ink-subtle line-through"
              : "text-base font-semibold text-ink"
          }
        >
          {getFullName(employee)}
        </Text>
        <Text className="text-sm text-ink-muted" numberOfLines={1}>
          {[employee.position, showDepartment && employee.departmentName]
            .filter(Boolean)
            .join(" · ")}
        </Text>
        <View className="flex-row flex-wrap gap-1.5">
          <Badge label={ROLE_LABELS[employee.role]} tone="neutral" />
          {disabled && (
            <Badge label={USER_STATUS_LABELS.disabled} tone="danger" />
          )}
          {!disabled && employee.mustChangePassword && (
            <Badge label="Laikinas slaptažodis" tone="brand" />
          )}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#8C96A5" />
    </Pressable>
  );
}
