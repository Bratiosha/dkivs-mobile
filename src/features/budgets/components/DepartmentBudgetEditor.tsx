import { useState } from "react";
import { View } from "react-native";

import { Alert, Button, TextField } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { formatMoney } from "@/features/trips/format";
import { getErrorMessage } from "@/lib/errors";

import { budgetsApi } from "../api/budgetsApi";
import { useBudgetUsage } from "../hooks/useBudget";
import { BudgetBar } from "./BudgetBar";

const toText = (v: number | null) =>
  v === null ? "" : String(v).replace(".", ",");

/** Tuščia — null; netinkama — undefined. */
export function parseAmount(text: string): number | null | undefined {
  const clean = text.replace(/\s/g, "").replace(",", ".");
  if (clean === "") return null;
  const n = Number(clean);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : undefined;
}

/** Padalinio metinis biudžetas ir šių metų panaudojimas (admin). */
export function DepartmentBudgetEditor({
  departmentId,
}: {
  departmentId: string;
}) {
  const year = new Date().getFullYear();
  const { usage, reload } = useBudgetUsage(departmentId, year);
  const [text, setText] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!usage) return null;
  const value = text ?? toText(usage.budget);
  const parsed = parseAmount(value);
  const dirty = text !== null && parsed !== usage.budget;

  const save = async () => {
    if (parsed === undefined) return setError("Įveskite sumą eurais.");
    setSaving(true);
    setError(null);
    try {
      await budgetsApi.setDepartmentBudget(departmentId, parsed);
      setText(null);
      reload();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View className="gap-2 border-t border-dashed border-surface-border pt-3">
      {usage.budget !== null ? (
        <BudgetBar
          budget={usage.budget}
          used={usage.approved}
          projected={usage.approved + usage.pending}
        />
      ) : (
        <Text className="text-sm text-ink-muted">
          {year} m. patvirtinta: {formatMoney(usage.approved)} · biudžetas
          nenustatytas
        </Text>
      )}
      <View className="flex-row items-end gap-2">
        <View className="flex-1">
          <TextField
            label={`Metinis biudžetas ${year}, €`}
            placeholder="be ribos"
            value={value}
            onChangeText={setText}
            keyboardType="decimal-pad"
          />
        </View>
        {dirty && <Button title="Išsaugoti" loading={saving} onPress={save} />}
      </View>
      {error && <Alert message={error} />}
    </View>
  );
}
