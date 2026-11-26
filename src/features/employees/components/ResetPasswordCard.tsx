import { useState } from "react";
import { Text } from "@/components/ui/Text";

import { Alert, Button, Card } from "@/components/ui";
import { getErrorMessage } from "@/lib/errors";

import { employeesApi } from "../api/employeesApi";
import type { CreatedEmployee, Employee } from "../types";
import { TempPasswordCard } from "./TempPasswordCard";

/** Naujas laikinas slaptažodis darbuotojui, pvz. pamiršus savąjį. */
export function ResetPasswordCard({
  employee,
  onReset,
}: {
  employee: Employee;
  onReset: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CreatedEmployee | null>(null);

  if (result) return <TempPasswordCard employee={result} />;

  const reset = async () => {
    setError(null);
    setBusy(true);
    try {
      setResult(await employeesApi.resetPassword(employee.id));
      onReset();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <Card className="gap-3">
      <Text className="font-display text-xl uppercase tracking-wide text-ink">
        Slaptažodis
      </Text>
      <Text className="text-sm leading-5 text-ink-muted">
        Jei darbuotojas pamiršo slaptažodį, sugeneruokite naują laikiną. Senasis
        nustos veikti, o prisijungęs darbuotojas turės jį pasikeisti.
      </Text>
      {error && <Alert message={error} />}
      {confirming ? (
        <>
          <Button
            title="Taip, sugeneruoti naują"
            variant="danger"
            loading={busy}
            onPress={reset}
          />
          <Button
            title="Atšaukti"
            variant="ghost"
            disabled={busy}
            onPress={() => setConfirming(false)}
          />
        </>
      ) : (
        <Button
          title="Naujas laikinas slaptažodis"
          variant="secondary"
          onPress={() => setConfirming(true)}
        />
      )}
    </Card>
  );
}
