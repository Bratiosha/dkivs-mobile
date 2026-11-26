import { useState } from "react";
import { View } from "react-native";
import { Text } from "@/components/ui/Text";

import { Alert, Badge, Button, Card, TextField } from "@/components/ui";
import { REPORT_STATUS_LABELS } from "@/constants/trips";
import { useSession } from "@/features/auth";
import { getErrorMessage } from "@/lib/errors";
import type { ReportStatus, TripRequest } from "@/types/domain";
import { getFullName } from "@/utils/user";

import { tripsApi } from "../api/tripsApi";
import { formatDateTime, REPORT_STATUS_TONES } from "../format";

type Action = "submit" | "verify" | "return" | "pay";

/**
 * Išlaidų ataskaitos būsena ir veiksmai: darbuotojas pateikia, finansai
 * (arba admin) patikrina, grąžina taisyti, pažymi apmokėta.
 */
export function ReportStatusCard({
  trip,
  expenseCount,
  flaggedCount = 0,
  onChanged,
}: {
  trip: TripRequest;
  expenseCount: number;
  /** Buhalterio pažymėti įrašai — grąžinant komentaras nebūtinas */
  flaggedCount?: number;
  onChanged: () => void;
}) {
  const { user } = useSession();
  const [comment, setComment] = useState("");
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [busy, setBusy] = useState<Action | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isOwner = trip.employee.id === user.id;
  const isReviewer =
    !isOwner && (user.role === "finance" || user.role === "admin");
  const status = trip.reportStatus;

  const run = async (action: Action, fn: () => Promise<void>) => {
    setError(null);
    setBusy(action);
    try {
      await fn();
      setComment("");
      setConfirmSubmit(false);
      onChanged();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const ownerHint: Partial<Record<ReportStatus, string>> = {
    open: "Pridėkite visas išlaidas su kvitais ir pateikite ataskaitą buhalterijai.",
    returned:
      "Buhalterija grąžino ataskaitą. Pataisykite išlaidas ir pateikite iš naujo.",
    submitted: "Ataskaita pateikta. Išlaidų keisti nebegalima.",
    verified: "Buhalterija patikrino ataskaitą. Laukiama apmokėjimo.",
    paid: "Išlaidos apmokėtos. Komandiruotė užbaigta.",
  };

  return (
    <Card className="gap-4">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="font-display text-xl uppercase tracking-wide text-ink">
          Išlaidų ataskaita
        </Text>
        <Badge
          label={REPORT_STATUS_LABELS[status]}
          tone={REPORT_STATUS_TONES[status]}
        />
      </View>

      {isOwner && ownerHint[status] && (
        <Text className="text-sm leading-5 text-ink-muted">
          {ownerHint[status]}
        </Text>
      )}

      {trip.reportComment && (
        <Alert
          tone={status === "returned" ? "danger" : "info"}
          message={`Buhalterijos komentaras: „${trip.reportComment}“`}
        />
      )}

      <View className="gap-1">
        {trip.reportSubmittedAt && (
          <Text className="text-xs text-ink-muted">
            Pateikta: {formatDateTime(trip.reportSubmittedAt)}
          </Text>
        )}
        {trip.reportReviewedBy && trip.reportReviewedAt && (
          <Text className="text-xs text-ink-muted">
            {status === "paid" ? "Apmokėjo" : "Tikrino"}:{" "}
            {getFullName(trip.reportReviewedBy)},{" "}
            {formatDateTime(trip.reportReviewedAt)}
          </Text>
        )}
      </View>

      {error && <Alert message={error} />}

      {/* Darbuotojas */}
      {isOwner &&
        (status === "open" || status === "returned") &&
        (confirmSubmit ? (
          <View className="gap-2">
            <Text className="text-base text-ink">
              Pateikti ataskaitą (išlaidų: {expenseCount})? Po to išlaidų keisti
              nebegalėsite.
            </Text>
            <Button
              title="Taip, pateikti"
              loading={busy === "submit"}
              onPress={() =>
                run("submit", () => tripsApi.submitReport(trip.id))
              }
            />
            <Button
              title="Ne"
              variant="ghost"
              disabled={busy !== null}
              onPress={() => setConfirmSubmit(false)}
            />
          </View>
        ) : (
          <Button
            title={
              status === "returned"
                ? "Pateikti iš naujo"
                : "Pateikti ataskaitą buhalterijai"
            }
            disabled={expenseCount === 0}
            onPress={() => setConfirmSubmit(true)}
          />
        ))}
      {isOwner &&
        (status === "open" || status === "returned") &&
        expenseCount === 0 && (
          <Text className="text-xs text-ink-muted">
            Pirmiausia pridėkite bent vieną išlaidą.
          </Text>
        )}

      {/* Buhalterija */}
      {isReviewer && status === "submitted" && (
        <View className="gap-3">
          <TextField
            label="Komentaras"
            placeholder={
              flaggedCount > 0
                ? `Pažymėta įrašų: ${flaggedCount}. Bendras komentaras nebūtinas`
                : "Privalomas grąžinant, pvz. trūksta taksi kvito"
            }
            value={comment}
            onChangeText={setComment}
            multiline
          />
          <Button
            title="Patikrinta"
            loading={busy === "verify"}
            disabled={busy !== null}
            onPress={() =>
              run("verify", () =>
                tripsApi.reviewReport(trip.id, "verify", comment),
              )
            }
          />
          <Button
            title="Grąžinti taisyti"
            variant="danger"
            loading={busy === "return"}
            disabled={busy !== null}
            onPress={() => {
              if (!comment.trim() && flaggedCount === 0) {
                setError(
                  "Grąžinant nurodykite, ką pataisyti: komentarą arba pažymėkite įrašus.",
                );
                return;
              }
              run("return", () =>
                tripsApi.reviewReport(trip.id, "return", comment),
              );
            }}
          />
        </View>
      )}
      {isReviewer && status === "verified" && (
        <Button
          title="Pažymėti apmokėta"
          loading={busy === "pay"}
          onPress={() =>
            run("pay", () => tripsApi.reviewReport(trip.id, "pay"))
          }
        />
      )}
      {isReviewer && status === "open" && (
        <Text className="text-sm text-ink-muted">
          Darbuotojas dar pildo išlaidas ir ataskaitos nepateikė.
        </Text>
      )}
    </Card>
  );
}
