import { View } from "react-native";
import { Text } from "@/components/ui/Text";

import { Avatar, Badge, Card } from "@/components/ui";
import { ROLE_LABELS } from "@/constants/roles";
import type { Session } from "@/types/domain";
import { getFullName, getInitials } from "@/utils/user";

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View className="gap-0.5">
      <Text className="font-display text-[12px] uppercase tracking-label text-ink-subtle">
        {label}
      </Text>
      <Text className="text-base text-ink">{value}</Text>
    </View>
  );
}

export function ProfileDetails({ session }: { session: Session }) {
  const { user, organization, department } = session;

  return (
    <View className="gap-4">
      <View className="items-center gap-3">
        <Avatar initials={getInitials(user)} size="lg" />
        <View className="items-center gap-1">
          <Text className="font-display text-[28px] font-bold uppercase leading-8 tracking-wide text-ink">
            {getFullName(user)}
          </Text>
          <Text className="text-sm text-ink-muted">{user.position}</Text>
        </View>
        <Badge label={ROLE_LABELS[user.role]} />
      </View>

      <Card className="gap-4">
        <Field label="El. paštas" value={user.email} />
        <Field label="Įmonė" value={organization.name} />
        <Field label="Padalinys" value={department.name} />
      </Card>
    </View>
  );
}
