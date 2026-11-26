import { useState } from "react";
import { View } from "react-native";
import { Text } from "@/components/ui/Text";

import { Alert, Button, Card, TextField } from "@/components/ui";
import { useSession } from "@/features/auth";
import { getErrorMessage } from "@/lib/errors";
import type { TripRequest } from "@/types/domain";

import { tripsApi } from "../api/tripsApi";

/**
 * Veiksmai su prašymu: vadovas / admin tvirtina arba atmeta, darbuotojas
 * gali atšaukti savo laukiantį prašymą. Teises galutinai tikrina DB.
 */
export function TripActions({
  trip,
  onChanged,
}: {
  trip: TripRequest;
  onChanged: () => void;
}) {
  const { user, department } = useSession();
  const [comment, setComment] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState<"approve" | "reject" | "cancel" | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  if (trip.status !== "pending") return null;

  const isOwn = trip.employee.id === user.id;
  const canDecide =
    !isOwn &&
    ((user.role === "manager" && department.id === trip.departmentId) ||
      user.role === "admin");

  const run = async (
    action: "approve" | "reject" | "cancel",
    fn: () => Promise<void>,
  ) => {
    setError(null);
    setBusy(action);
    try {
      await fn();
      onChanged();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  if (canDecide) {
    return (
      <Card className="gap-4">
        <Text className="font-display text-xl uppercase tracking-wide text-ink">
          Jūsų sprendimas
        </Text>
        {error && <Alert message={error} />}
        <TextField
          label="Komentaras"
          placeholder="Privalomas atmetant, pvz. kodėl atmetate ar ką pakeisti"
          value={comment}
          onChangeText={setComment}
          multiline
        />
        <Button
          title="Patvirtinti"
          loading={busy === "approve"}
          disabled={busy !== null}
          onPress={() =>
            run("approve", () => tripsApi.decide(trip.id, true, comment))
          }
        />
        <Button
          title="Atmesti"
          variant="danger"
          loading={busy === "reject"}
          disabled={busy !== null}
          onPress={() => {
            if (!comment.trim()) {
              setError("Atmetant prašymą būtina nurodyti priežastį.");
              return;
            }
            run("reject", () => tripsApi.decide(trip.id, false, comment));
          }}
        />
      </Card>
    );
  }

  if (isOwn) {
    return (
      <View className="gap-3">
        <Alert
          tone="info"
          message="Prašymas laukia sprendimo. Jį tvirtina jūsų padalinio vadovas arba administratorius — savo prašymo tvirtinti negalima."
        />
        {error && <Alert message={error} />}
        {confirmCancel ? (
          <Card className="gap-3">
            <Text className="text-base text-ink">
              Ar tikrai norite atšaukti šį prašymą?
            </Text>
            <Button
              title="Taip, atšaukti"
              variant="danger"
              loading={busy === "cancel"}
              onPress={() => run("cancel", () => tripsApi.cancel(trip.id))}
            />
            <Button
              title="Ne"
              variant="ghost"
              disabled={busy !== null}
              onPress={() => setConfirmCancel(false)}
            />
          </Card>
        ) : (
          <Button
            title="Atšaukti prašymą"
            variant="secondary"
            onPress={() => setConfirmCancel(true)}
          />
        )}
      </View>
    );
  }

  // Mato, bet tvirtinti negali (pvz. finansai ar kito padalinio vadovas)
  return (
    <Alert
      tone="info"
      message="Prašymas laukia sprendimo. Tvirtinti gali darbuotojo padalinio vadovas arba administratorius."
    />
  );
}
