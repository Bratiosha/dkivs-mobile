import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { formatMoney } from "@/features/trips/format";

import { budgetLevel, usagePercent } from "../limits";

const FILL = { ok: "#11804F", near: "#FFB21A", over: "#C8371E" } as const;

/** Biudžeto juosta: patvirtinta (ištisinė) + numatoma (šviesesnė). */
export function BudgetBar({
  budget,
  used,
  projected,
}: {
  budget: number;
  used: number;
  /** Bendra suma kartu su numatoma (pvz. patvirtinus šią) */
  projected?: number;
}) {
  const total = projected ?? used;
  const percent = usagePercent(total, budget);
  const level = budgetLevel(percent);
  const width = (v: number) =>
    `${Math.min(100, budget > 0 ? (v / budget) * 100 : 0)}%` as const;

  return (
    <View className="gap-1.5">
      <View
        className="overflow-hidden rounded-full bg-surface-muted"
        style={{ height: 10 }}
      >
        {projected !== undefined && projected > used && (
          <View
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: width(projected),
              backgroundColor: FILL[level],
              opacity: 0.35,
            }}
          />
        )}
        <View
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: width(used),
            backgroundColor: FILL[level],
          }}
        />
      </View>
      <View className="flex-row justify-between">
        <Text className="font-mono text-[12px] text-ink-muted">
          {formatMoney(total)} / {formatMoney(budget)}
        </Text>
        <Text
          className="font-mono text-[12px] font-bold"
          style={{ color: level === "ok" ? "#5A6577" : FILL[level] }}
        >
          {percent} %
        </Text>
      </View>
    </View>
  );
}
