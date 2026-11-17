import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { ROLE_LABELS } from "@/constants/roles";
import type { Session } from "@/types/domain";
import React from "react";

export function WelcomeCard({ session }: { session: Session }) {
  const { user, organization, department } = session;

  return (
    <View className="gap-4 rounded-3xl bg-brand-600 p-5">
      <View className="gap-1">
        <Text className="text-sm text-brand-100">Sveiki sugrįžę,</Text>
        <Text className="text-2xl font-bold text-white">
          {user.firstName} {user.lastName}
        </Text>
      </View>

      <View className="gap-2 rounded-2xl bg-brand-700 p-4">
        <View className="flex-row items-center gap-2">
          <Ionicons name="business" size={16} color="#DCE7FE" />
          <Text className="text-sm font-medium text-white">
            {organization.name}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Ionicons name="people" size={16} color="#DCE7FE" />
          <Text className="text-sm text-brand-100">
            {department.name} · {ROLE_LABELS[user.role]}
          </Text>
        </View>
      </View>
    </View>
  );
}
