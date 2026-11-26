import { View } from "react-native";

import { Alert, Card } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { useSession } from "@/features/auth";
import { formatMoney } from "@/features/trips/format";
import type { TripRequest } from "@/types/domain";

import { useBudgetUsage, useTripCostLimit } from "../hooks/useBudget";
import { afterApproval, budgetLevel, usagePercent } from "../limits";
import { BudgetBar } from "./BudgetBar";

/**
 * Tvirtinančiam: kaip ši komandiruotė paveiks padalinio metų biudžetą ir
 * ar neviršija vienos komandiruotės limito (F-03).
 */
export function TripBudgetCard({ trip }: { trip: TripRequest }) {
  const { organization } = useSession();
  const year = Number(trip.startDate.slice(0, 4));
  const { usage } = useBudgetUsage(trip.departmentId, year, trip.status);
  const limit = useTripCostLimit(organization.id);
  const cost = trip.estimatedCost ?? 0;

  const overLimit = limit !== null && cost > limit;
  if (!usage || (usage.budget === null && !overLimit)) return null;

  const approved = trip.status === "approved";
  const projected =
    usage.budget !== null ? afterApproval(usage, cost, approved) : 0;
  const level =
    usage.budget !== null
      ? budgetLevel(usagePercent(projected, usage.budget))
      : "ok";

  return (
    <View className="gap-2">
      <Text className="font-display text-[13px] uppercase tracking-label text-ink-muted">
        Biudžetas {year} · {trip.departmentName}
      </Text>
      <Card className="gap-3">
        {usage.budget !== null && (
          <>
            <BudgetBar
              budget={usage.budget}
              used={usage.approved}
              projected={approved ? undefined : projected}
            />
            <Text className="text-sm leading-5 text-ink-muted">
              Patvirtinta: {formatMoney(usage.approved)}
              {usage.pending > 0
                ? ` · laukia sprendimo: ${formatMoney(usage.pending)}`
                : ""}
              {!approved && cost > 0
                ? ` · ši komandiruotė: ${formatMoney(cost)}`
                : ""}
            </Text>
            {level === "over" && (
              <Alert
                tone="warning"
                message={
                  approved
                    ? `Padalinio metų biudžetas viršytas ${formatMoney(projected - usage.budget)}.`
                    : `Patvirtinus biudžetas bus viršytas ${formatMoney(projected - usage.budget)}.`
                }
              />
            )}
            {level === "near" && !approved && (
              <Alert
                tone="warning"
                message="Patvirtinus bus panaudota daugiau nei 80 % metų biudžeto."
              />
            )}
          </>
        )}
        {overLimit && (
          <Alert
            tone="warning"
            message={`Planuotos išlaidos ${formatMoney(cost)} viršija įmonės vienos komandiruotės limitą ${formatMoney(limit)}.`}
          />
        )}
      </Card>
    </View>
  );
}
