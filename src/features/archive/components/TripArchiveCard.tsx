import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { Alert, Button, Card } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { useSession } from "@/features/auth";
import { formatDateTime } from "@/features/trips/format";
import { getErrorMessage } from "@/lib/errors";
import type { TripRequest } from "@/types/domain";
import { todayIso } from "@/utils/date";

import { archiveApi } from "../api";
import { isFinished, retainUntil } from "../retention";
import { useArchivePolicy } from "../useArchivePolicy";

/** Archyvo būsena, saugojimo terminas ir admin veiksmai (F-22). */
export function TripArchiveCard({
  trip,
  onChanged,
}: {
  trip: TripRequest;
  onChanged: () => void;
}) {
  const router = useRouter();
  const { user, organization } = useSession();
  const policy = useArchivePolicy(organization.id);
  const [busy, setBusy] = useState(false);
  const [confirmPurge, setConfirmPurge] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = user.role === "admin";
  const finished = isFinished(trip);
  if (!trip.archivedAt && !(isAdmin && finished)) return null;

  const until = retainUntil(trip.endDate, policy.retentionYears);
  const expired = !!trip.archivedAt && until < todayIso();

  const run = async (fn: () => Promise<void>, after?: () => void) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      (after ?? onChanged)();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="gap-2">
      <Text className="font-display text-[13px] uppercase tracking-label text-ink-muted">
        Archyvas
      </Text>
      <Card className="gap-3">
        {trip.archivedAt ? (
          <Text className="text-sm leading-5 text-ink">
            Archyvuota {formatDateTime(trip.archivedAt)}. Saugoma iki{" "}
            <Text className="font-mono text-sm font-bold text-ink">
              {until}
            </Text>{" "}
            ({policy.retentionYears} m. nuo grįžimo).
          </Text>
        ) : (
          <Text className="text-sm leading-5 text-ink-muted">
            Komandiruotė užbaigta. Ji bus archyvuota automatiškai po{" "}
            {policy.archiveAfterDays} d. arba galite tai padaryti dabar.
          </Text>
        )}
        {expired && (
          <Alert
            tone="warning"
            message="Saugojimo terminas suėjo — dokumentus galima sunaikinti."
          />
        )}
        {error && <Alert message={error} />}

        {isAdmin && !trip.archivedAt && (
          <Button
            title="Archyvuoti"
            variant="secondary"
            loading={busy}
            onPress={() => run(() => archiveApi.setArchived(trip.id, true))}
          />
        )}
        {isAdmin && trip.archivedAt && !confirmPurge && (
          <Button
            title="Grąžinti iš archyvo"
            variant="ghost"
            loading={busy}
            onPress={() => run(() => archiveApi.setArchived(trip.id, false))}
          />
        )}
        {isAdmin && expired && !confirmPurge && (
          <Button
            title="Sunaikinti dokumentus"
            variant="danger"
            onPress={() => setConfirmPurge(true)}
          />
        )}
        {confirmPurge && (
          <View className="gap-2">
            <Text className="text-sm leading-5 text-ink">
              Bus negrįžtamai ištrinta komandiruotė {trip.regNumber}, jos
              išlaidos, kvitai ir priedai. Veiksmų žurnale liks įrašas apie
              sunaikinimą.
            </Text>
            <Button
              title="Taip, sunaikinti"
              variant="danger"
              loading={busy}
              onPress={() =>
                run(
                  () => archiveApi.purge(trip.id),
                  () => router.replace("/archive"),
                )
              }
            />
            <Button
              title="Atšaukti"
              variant="ghost"
              disabled={busy}
              onPress={() => setConfirmPurge(false)}
            />
          </View>
        )}
      </Card>
    </View>
  );
}
