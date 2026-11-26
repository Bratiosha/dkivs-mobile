import React, { type ReactNode } from "react";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { ROLE_LABELS } from "@/constants/roles";
import type { Session } from "@/types/domain";

function PassField({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-w-0 flex-1 gap-0.5">
      <Text className="font-display text-[12px] uppercase tracking-label text-brand-200">
        {label}
      </Text>
      <Text className="text-[15px] font-semibold text-white" numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

/** Darbuotojo „pažymėjimas“: vardas, įmonė, padalinys, rolė. */
export function WelcomeCard({
  session,
  action,
}: {
  session: Session;
  /** Pvz. pranešimų varpelis šalia įmonės kodo */
  action?: ReactNode;
}) {
  const { user, organization, department } = session;

  return (
    <View className="gap-4 rounded-2xl bg-brand-600 p-5">
      <View className="flex-row items-center justify-between">
        <Text className="font-display text-[13px] uppercase tracking-label text-brand-200">
          Sveiki sugrįžę
        </Text>
        <View className="flex-row items-center gap-2">
          {action}
          {/* Įmonės kodas — kaip aviakompanijos kodas bilietuose */}
          <View className="rounded-md bg-signal px-2 py-0.5">
            <Text className="font-mono text-[13px] font-bold text-brand-700">
              {organization.code}
            </Text>
          </View>
        </View>
      </View>

      <Text className="font-display text-[34px] font-bold uppercase leading-9 tracking-wide text-white">
        {user.firstName} {user.lastName}
      </Text>

      <View className="border-t border-dashed border-brand-200/40" />

      <View className="flex-row gap-4">
        <PassField label="Įmonė" value={organization.name} />
        <PassField label="Padalinys" value={department.name} />
        <PassField label="Rolė" value={ROLE_LABELS[user.role]} />
      </View>
    </View>
  );
}
