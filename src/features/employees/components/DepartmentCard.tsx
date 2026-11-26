import { useState } from "react";
import { View } from "react-native";

import { Alert, Button, Card, TextField } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { DepartmentBudgetEditor } from "@/features/budgets";
import { getErrorMessage } from "@/lib/errors";

import { employeesApi } from "../api/employeesApi";
import type { DepartmentStats } from "../hooks/useDepartments";

type Mode = "view" | "rename" | "confirmDelete";

/** Padalinys: darbuotojai, vadovai, pervadinimas ir šalinimas. */
export function DepartmentCard({
  department,
  onChanged,
}: {
  department: DepartmentStats;
  onChanged: () => void;
}) {
  const [mode, setMode] = useState<Mode>("view");
  const [name, setName] = useState(department.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      setMode("view");
      onChanged();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const cancel = () => {
    setMode("view");
    setName(department.name);
    setError(null);
  };

  return (
    <Card className="gap-3">
      {mode === "rename" ? (
        <TextField
          label="Padalinio pavadinimas"
          value={name}
          onChangeText={setName}
          autoFocus
          maxLength={80}
        />
      ) : (
        <View className="gap-1">
          <Text className="font-display text-[22px] font-bold uppercase tracking-wide text-ink">
            {department.name}
          </Text>
          <Text className="font-mono text-[13px] text-ink-muted">
            Darbuotojų: {department.employeeCount}
          </Text>
          <Text className="text-sm text-ink-muted">
            {department.managers.length > 0
              ? `Vadovas: ${department.managers.join(", ")}`
              : "Vadovo nėra — prašymus tvirtins administratorius"}
          </Text>
        </View>
      )}

      {mode === "view" && (
        <DepartmentBudgetEditor departmentId={department.id} />
      )}

      {error && <Alert message={error} />}

      {mode === "view" && (
        <View className="flex-row gap-2">
          <Button
            title="Pervadinti"
            variant="secondary"
            className="flex-1"
            onPress={() => setMode("rename")}
          />
          {department.employeeCount === 0 && (
            <Button
              title="Šalinti"
              variant="danger"
              className="flex-1"
              onPress={() => setMode("confirmDelete")}
            />
          )}
        </View>
      )}

      {mode === "rename" && (
        <View className="flex-row gap-2">
          <Button
            title="Atšaukti"
            variant="ghost"
            className="flex-1"
            onPress={cancel}
          />
          <Button
            title="Išsaugoti"
            className="flex-1"
            loading={busy}
            disabled={name.trim() === department.name || name.trim().length < 2}
            onPress={() =>
              run(() => employeesApi.renameDepartment(department.id, name))
            }
          />
        </View>
      )}

      {mode === "confirmDelete" && (
        <View className="gap-2">
          <Text className="text-sm text-ink">
            Pašalinti padalinį „{department.name}“? Veiksmo atšaukti negalima.
          </Text>
          <View className="flex-row gap-2">
            <Button
              title="Ne"
              variant="ghost"
              className="flex-1"
              onPress={cancel}
            />
            <Button
              title="Taip, šalinti"
              variant="danger"
              className="flex-1"
              loading={busy}
              onPress={() =>
                run(() => employeesApi.deleteDepartment(department.id))
              }
            />
          </View>
        </View>
      )}
    </Card>
  );
}
