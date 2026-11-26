import { useEffect, useState } from "react";
import { View } from "react-native";

import { Alert, Button, Card, TextField } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { getErrorMessage } from "@/lib/errors";

import { budgetsApi } from "../api/budgetsApi";
import { parseAmount } from "./DepartmentBudgetEditor";

/** Įmonės vienos komandiruotės limitas (admin). */
export function TripLimitEditor({
  organizationId,
}: {
  organizationId: string;
}) {
  const [saved, setSaved] = useState<number | null | undefined>(undefined);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    budgetsApi
      .getTripCostLimit(organizationId)
      .then((v) => {
        setSaved(v);
        setText(v === null ? "" : String(v).replace(".", ","));
      })
      .catch((e) => setError(getErrorMessage(e)));
  }, [organizationId]);

  const parsed = parseAmount(text);
  const dirty = saved !== undefined && parsed !== saved;

  const save = async () => {
    if (parsed === undefined || parsed === 0)
      return setError("Įveskite teigiamą sumą arba palikite tuščią.");
    setSaving(true);
    setError(null);
    try {
      await budgetsApi.setTripCostLimit(parsed);
      setSaved(parsed);
      setDone(true);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="gap-3">
      <Text className="text-sm leading-5 text-ink-muted">
        Jei planuotos vienos komandiruotės išlaidos viršys limitą, darbuotojas
        ir tvirtinantis vadovas matys įspėjimą.
      </Text>
      <View className="flex-row items-end gap-2">
        <View className="flex-1">
          <TextField
            label="Vienos komandiruotės limitas, €"
            placeholder="be ribos"
            value={text}
            onChangeText={(v) => {
              setText(v);
              setDone(false);
            }}
            keyboardType="decimal-pad"
          />
        </View>
        {dirty && <Button title="Išsaugoti" loading={saving} onPress={save} />}
      </View>
      {error && <Alert message={error} />}
      {done && !dirty && <Alert tone="info" message="Limitas išsaugotas." />}
    </Card>
  );
}
