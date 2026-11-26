import { useState } from "react";
import { View } from "react-native";

import { Alert, Button, Card, TextField } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { getErrorMessage } from "@/lib/errors";
import type { TripRequest } from "@/types/domain";

import { tripsApi } from "../api/tripsApi";
import { formatDateTime, formatMoney } from "../format";
import { parseMoney } from "../schemas";

const MONEY_RE = /^\d+([.,]\d{1,2})?$/;

/** Buhalteris / admin įrašo darbuotojui išmokėtą avansą. */
export function AdvanceCard({
  trip,
  onSaved,
}: {
  trip: TripRequest;
  onSaved: () => void;
}) {
  const [value, setValue] = useState(
    trip.advanceAmount !== null
      ? trip.advanceAmount.toFixed(2).replace(".", ",")
      : "",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    const trimmed = value.trim();
    if (trimmed !== "" && !MONEY_RE.test(trimmed)) {
      setError("Įveskite sumą, pvz. 300 arba 300,50.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      // Tuščias laukas — avanso įrašas pašalinamas
      await tripsApi.recordAdvance(trip.id, parseMoney(trimmed) ?? 0);
      onSaved();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="gap-3">
      <View className="flex-row items-baseline justify-between gap-3">
        <Text className="font-display text-xl uppercase tracking-wide text-ink">
          Avansas
        </Text>
        {trip.advanceAmount !== null && trip.advancePaidAt && (
          <Text className="font-mono text-xs text-ink-muted">
            {formatMoney(trip.advanceAmount)} ·{" "}
            {formatDateTime(trip.advancePaidAt)}
          </Text>
        )}
      </View>
      <Text className="text-sm leading-5 text-ink-muted">
        {trip.advanceNeeded
          ? "Darbuotojas prašė avanso. Įrašykite išmokėtą sumą — galutinis atsiskaitymas bus apskaičiuotas automatiškai."
          : "Jei darbuotojui buvo išmokėtas avansas, įrašykite sumą."}
      </Text>
      {error && <Alert message={error} />}
      <TextField
        label="Išmokėta suma, €"
        placeholder="pvz. 300"
        icon="cash-outline"
        keyboardType="decimal-pad"
        value={value}
        onChangeText={setValue}
      />
      <Button
        title="Išsaugoti avansą"
        variant="secondary"
        loading={busy}
        onPress={save}
      />
    </Card>
  );
}
