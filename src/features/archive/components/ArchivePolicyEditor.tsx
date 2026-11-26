import { useEffect, useState } from "react";
import { View } from "react-native";

import { Alert, Button, Card, TextField } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { getErrorMessage } from "@/lib/errors";

import { archiveApi, type ArchivePolicy } from "../api";

/** Archyvavimo ir saugojimo termino nustatymai (admin). */
export function ArchivePolicyEditor({
  organizationId,
}: {
  organizationId: string;
}) {
  const [saved, setSaved] = useState<ArchivePolicy | null>(null);
  const [days, setDays] = useState("");
  const [years, setYears] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    archiveApi
      .getPolicy(organizationId)
      .then((p) => {
        setSaved(p);
        setDays(String(p.archiveAfterDays));
        setYears(String(p.retentionYears));
      })
      .catch((e) => setError(getErrorMessage(e)));
  }, [organizationId]);

  const d = Number(days);
  const y = Number(years);
  const validDays = Number.isInteger(d) && d >= 0 && d <= 3650;
  const validYears = Number.isInteger(y) && y >= 1 && y <= 50;
  const dirty =
    saved !== null &&
    (d !== saved.archiveAfterDays || y !== saved.retentionYears);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const policy = { archiveAfterDays: d, retentionYears: y };
      await archiveApi.setPolicy(policy);
      setSaved(policy);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="gap-3">
      <Text className="font-display text-[17px] uppercase tracking-wide text-ink">
        Archyvavimas
      </Text>
      <Text className="text-sm leading-5 text-ink-muted">
        Užbaigtos komandiruotės (apmokėtos, atmestos, atšauktos) kasdien
        perkeliamos į archyvą. Buhalterinės apskaitos dokumentai paprastai
        saugomi 10 metų — po to juos galima sunaikinti.
      </Text>
      <View className="flex-row gap-2">
        <View className="flex-1">
          <TextField
            label="Archyvuoti po, d."
            value={days}
            onChangeText={setDays}
            keyboardType="number-pad"
            maxLength={4}
            error={validDays ? undefined : "0–3650"}
          />
        </View>
        <View className="flex-1">
          <TextField
            label="Saugoti, m."
            value={years}
            onChangeText={setYears}
            keyboardType="number-pad"
            maxLength={2}
            error={validYears ? undefined : "1–50"}
          />
        </View>
      </View>
      {error && <Alert message={error} />}
      {dirty && validDays && validYears && (
        <Button title="Išsaugoti" loading={saving} onPress={save} />
      )}
    </Card>
  );
}
