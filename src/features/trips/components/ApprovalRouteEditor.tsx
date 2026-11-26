import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";

import { Alert, Button, Card, TextField } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { getErrorMessage } from "@/lib/errors";
import { cn } from "@/utils/cn";

import { approvalRouteApi, type ApprovalRoute } from "../api/approvalRouteApi";

const ROLES: { value: ApprovalRoute["secondApproverRole"]; label: string }[] = [
  { value: "admin", label: "Administratorius" },
  { value: "finance", label: "Buhalteris" },
];

/** Tvirtinimo maršruto nustatymas (F-15, admin). */
export function ApprovalRouteEditor({
  organizationId,
}: {
  organizationId: string;
}) {
  const [saved, setSaved] = useState<ApprovalRoute | null>(null);
  const [threshold, setThreshold] = useState("");
  const [role, setRole] =
    useState<ApprovalRoute["secondApproverRole"]>("admin");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    approvalRouteApi
      .get(organizationId)
      .then((r) => {
        setSaved(r);
        setThreshold(
          r.threshold === null ? "" : String(r.threshold).replace(".", ","),
        );
        setRole(r.secondApproverRole);
      })
      .catch((e) => setError(getErrorMessage(e)));
  }, [organizationId]);

  const clean = threshold.replace(/\s/g, "").replace(",", ".");
  const parsed = clean === "" ? null : Number(clean);
  const valid = parsed === null || (Number.isFinite(parsed) && parsed >= 0);
  const dirty =
    saved !== null &&
    (parsed !== saved.threshold || role !== saved.secondApproverRole);

  const save = async () => {
    if (!valid) return;
    setSaving(true);
    setError(null);
    try {
      const route = { threshold: parsed, secondApproverRole: role };
      await approvalRouteApi.set(route);
      setSaved(route);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="gap-3">
      <Text className="font-display text-[17px] uppercase tracking-wide text-ink">
        Tvirtinimo maršrutas
      </Text>
      <Text className="text-sm leading-5 text-ink-muted">
        Visus prašymus pirmiausia tvirtina padalinio vadovas. Jei planuota suma
        ne mažesnė už ribą — dar ir antras tvirtintojas. Tuščia riba — vienas
        žingsnis.
      </Text>
      <TextField
        label="Antro patvirtinimo riba, €"
        placeholder="be antro žingsnio"
        value={threshold}
        onChangeText={setThreshold}
        keyboardType="decimal-pad"
        error={valid ? undefined : "Įveskite sumą eurais"}
      />
      {parsed !== null && (
        <View className="gap-1.5">
          <Text className="font-display text-[12px] uppercase tracking-label text-ink-subtle">
            Antras tvirtintojas
          </Text>
          <View className="flex-row gap-2">
            {ROLES.map((r) => (
              <Pressable
                key={r.value}
                accessibilityRole="radio"
                accessibilityState={{ selected: role === r.value }}
                onPress={() => setRole(r.value)}
                className={cn(
                  "flex-1 items-center rounded-xl border py-3",
                  role === r.value
                    ? "border-brand-600 bg-brand-50"
                    : "border-surface-border bg-surface",
                )}
              >
                <Text
                  className={cn(
                    "text-[15px] font-medium",
                    role === r.value ? "text-brand-600" : "text-ink-muted",
                  )}
                >
                  {r.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
      {error && <Alert message={error} />}
      {dirty && valid && (
        <Button title="Išsaugoti maršrutą" loading={saving} onPress={save} />
      )}
    </Card>
  );
}
