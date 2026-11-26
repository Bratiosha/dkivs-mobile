import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Text } from "@/components/ui/Text";

import { FormChoiceField } from "@/components/form/FormChoiceField";
import { Alert, Button, Card } from "@/components/ui";
import { ROLE_LABELS, USER_STATUS_LABELS } from "@/constants/roles";
import { getErrorMessage } from "@/lib/errors";
import type { Department, Role } from "@/types/domain";

import { employeesApi } from "../api/employeesApi";
import { editEmployeeSchema, type EditEmployeeFormValues } from "../schemas";
import type { Employee } from "../types";

const ROLE_CHOICES = (Object.keys(ROLE_LABELS) as Role[]).map((role) => ({
  value: role,
  label: ROLE_LABELS[role],
}));

const STATUS_CHOICES = (["active", "disabled"] as const).map((status) => ({
  value: status,
  label: USER_STATUS_LABELS[status],
}));

/** Admin keičia darbuotojo rolę, padalinį ir būseną. */
export function EditEmployeeForm({
  employee,
  onSaved,
}: {
  employee: Employee;
  onSaved: () => void;
}) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [serverError, setServerError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    employeesApi
      .listDepartments()
      .then(setDepartments)
      .catch((error) => setServerError(getErrorMessage(error)));
  }, []);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting, isDirty },
    reset,
  } = useForm<EditEmployeeFormValues>({
    resolver: zodResolver(editEmployeeSchema),
    defaultValues: {
      role: employee.role,
      departmentId: employee.departmentId,
      status: employee.status === "disabled" ? "disabled" : "active",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    setSaved(false);
    try {
      await employeesApi.update(employee.id, values);
      reset(values);
      setSaved(true);
      onSaved();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <Card className="gap-4">
      <Text className="font-display text-xl uppercase tracking-wide text-ink">
        Keisti duomenis
      </Text>
      {serverError && <Alert message={serverError} />}
      {saved && !isDirty && (
        <Alert tone="info" message="Pakeitimai išsaugoti." />
      )}

      <FormChoiceField
        control={control}
        name="role"
        label="Rolė"
        choices={ROLE_CHOICES}
      />
      <FormChoiceField
        control={control}
        name="departmentId"
        label="Padalinys"
        choices={departments.map((d) => ({ value: d.id, label: d.name }))}
      />
      <FormChoiceField
        control={control}
        name="status"
        label="Būsena"
        choices={STATUS_CHOICES}
      />
      <Text className="text-sm text-ink-muted">
        Užblokuotas darbuotojas negali prisijungti ir nemato įmonės duomenų.
      </Text>

      <Button
        title="Išsaugoti"
        loading={isSubmitting}
        disabled={!isDirty}
        onPress={() => onSubmit()}
      />
    </Card>
  );
}
