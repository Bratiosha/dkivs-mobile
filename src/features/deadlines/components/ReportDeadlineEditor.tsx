import { useEffect, useState } from "react";
import { View } from "react-native";

import { Alert, Button, Card, TextField } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { getErrorMessage } from "@/lib/errors";

import { deadlinesApi } from "../api";

/** Ataskaitos pateikimo termino nustatymas (admin). */
export function ReportDeadlineEditor({
  organizationId,
}: {
  organizationId: string;
}) {
  const [saved, setSaved] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    deadlinesApi
      .getReportDeadlineDays(organizationId)
      .then((d) => {
        setSaved(d);
        setText(String(d));
      })
      .catch((e) => setError(getErrorMessage(e)));
  }, [organizationId]);

  const value = Number(text);
  const valid = Number.isInteger(value) && value >= 1 && value <= 90;
  const dirty = saved !== null && value !== saved;

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await deadlinesApi.setReportDeadlineDays(value);
      setSaved(value);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="gap-3">
      <Text className="text-sm leading-5 text-ink-muted">
        Per kiek kalendorinių dienų po grįžimo darbuotojas turi pateikti išlaidų
        ataskaitą. Likus 2 d. ir praleidus terminą jis gaus priminimą.
      </Text>
      <View className="flex-row items-end gap-2">
        <View className="flex-1">
          <TextField
            label="Ataskaitos terminas, d."
            value={text}
            onChangeText={setText}
            keyboardType="number-pad"
            maxLength={2}
            error={text !== "" && !valid ? "Nuo 1 iki 90" : undefined}
          />
        </View>
        {dirty && valid && (
          <Button title="Išsaugoti" loading={saving} onPress={save} />
        )}
      </View>
      {error && <Alert message={error} />}
    </Card>
  );
}
