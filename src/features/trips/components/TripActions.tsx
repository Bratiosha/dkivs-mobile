import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { Alert, Button, Card, TextField } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { useSession } from "@/features/auth";
import { getErrorMessage } from "@/lib/errors";
import type { TripRequest } from "@/types/domain";

import { tripsApi } from "../api/tripsApi";
import { canDecideTrip, needsSecondStep } from "../approvalRoute";
import { formatMoney } from "../format";
import { useApprovalRoute } from "../hooks/useApprovalRoute";

type Action = "approve" | "return" | "reject" | "cancel";

/**
 * Veiksmai su prašymu: vadovas / admin tvirtina, grąžina tikslinti arba
 * atmeta; darbuotojas redaguoja, pataiso grąžintą ar atšaukia savo
 * prašymą. Teises galutinai tikrina DB.
 */
export function TripActions({
  trip,
  onChanged,
}: {
  trip: TripRequest;
  onChanged: () => void;
}) {
  const router = useRouter();
  const { user, organization } = useSession();
  const route = useApprovalRoute(organization.id);
  const [comment, setComment] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState<Action | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (trip.status !== "pending" && trip.status !== "returned") return null;

  const isOwn = trip.employee.id === user.id;
  const canDecide = canDecideTrip(trip, user, route);
  const secondStepAfter = needsSecondStep(trip, user.role, route);
  const secondRoleLabel =
    route.secondApproverRole === "finance" ? "buhalteris" : "administratorius";

  const run = async (action: Action, fn: () => Promise<void>) => {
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

  /** Grąžinant ir atmetant komentaras privalomas */
  const withComment = (action: Action, fn: () => Promise<void>) => {
    if (!comment.trim()) {
      setError(
        action === "return"
          ? "Grąžinant parašykite, ką darbuotojas turi pataisyti."
          : "Atmetant prašymą būtina nurodyti priežastį.",
      );
      return;
    }
    run(action, fn);
  };

  const edit = () =>
    router.push({ pathname: "/edit-trip/[id]", params: { id: trip.id } });

  if (canDecide) {
    return (
      <Card className="gap-4">
        <Text className="font-display text-xl uppercase tracking-wide text-ink">
          Jūsų sprendimas
        </Text>
        {trip.firstApprovedBy && (
          <Alert
            tone="info"
            message={`Antras tvirtinimo žingsnis: ${trip.firstApprovedBy.firstName} ${trip.firstApprovedBy.lastName} jau patvirtino${trip.decisionComment ? ` („${trip.decisionComment}“)` : ""}.`}
          />
        )}
        {secondStepAfter && route.threshold !== null && (
          <Alert
            tone="info"
            message={`Planuota suma ≥ ${formatMoney(route.threshold)} — patvirtinus prašymą dar tvirtins ${secondRoleLabel}.`}
          />
        )}
        {error && <Alert message={error} />}
        <TextField
          label="Komentaras"
          placeholder="Privalomas grąžinant ar atmetant, pvz. ką pataisyti"
          value={comment}
          onChangeText={setComment}
          multiline
        />
        <Button
          title={secondStepAfter ? "Patvirtinti ir perduoti" : "Patvirtinti"}
          loading={busy === "approve"}
          disabled={busy !== null}
          onPress={() =>
            run("approve", () => tripsApi.decide(trip.id, true, comment))
          }
        />
        <Button
          title="Grąžinti tikslinti"
          variant="secondary"
          loading={busy === "return"}
          disabled={busy !== null}
          onPress={() =>
            withComment("return", () =>
              tripsApi.returnForChanges(trip.id, comment),
            )
          }
        />
        <Button
          title="Atmesti"
          variant="danger"
          loading={busy === "reject"}
          disabled={busy !== null}
          onPress={() =>
            withComment("reject", () =>
              tripsApi.decide(trip.id, false, comment),
            )
          }
        />
      </Card>
    );
  }

  if (isOwn) {
    return (
      <View className="gap-3">
        {trip.status === "returned" ? (
          <Alert
            message={`Vadovas grąžino prašymą tikslinti: „${trip.decisionComment ?? ""}“. Pataisykite ir pateikite iš naujo.`}
          />
        ) : (
          <Alert
            tone="info"
            message={
              trip.firstApprovedBy
                ? `Vadovas patvirtino — prašymas laukia antro patvirtinimo (${secondRoleLabel}). Redaguojant pirmas patvirtinimas panaikinamas.`
                : "Prašymas laukia sprendimo. Jį tvirtina jūsų padalinio vadovas arba administratorius — savo prašymo tvirtinti negalima. Kol sprendimo nėra, prašymą galite redaguoti."
            }
          />
        )}
        {error && <Alert message={error} />}

        <Button
          title={
            trip.status === "returned"
              ? "Taisyti ir pateikti iš naujo"
              : "Redaguoti prašymą"
          }
          variant={trip.status === "returned" ? "primary" : "secondary"}
          disabled={busy !== null}
          onPress={edit}
        />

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
            variant="ghost"
            onPress={() => setConfirmCancel(true)}
          />
        )}
      </View>
    );
  }

  // Mato, bet veikti negali (pvz. finansai ar kito padalinio vadovas)
  return (
    <Alert
      tone="info"
      message={
        trip.status === "returned"
          ? "Prašymas grąžintas darbuotojui tikslinti."
          : trip.firstApprovedBy
            ? `Vadovas patvirtino — laukia antro patvirtinimo (${secondRoleLabel}).`
            : "Prašymas laukia sprendimo. Tvirtinti gali darbuotojo padalinio vadovas arba administratorius."
      }
    />
  );
}
