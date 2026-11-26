import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { View } from "react-native";
import { Text } from "@/components/ui/Text";

import { FormChoiceField } from "@/components/form/FormChoiceField";
import { FormTextField } from "@/components/form/FormTextField";
import { Alert, Button, Card } from "@/components/ui";
import { ROLE_LABELS } from "@/constants/roles";
import { useSession } from "@/features/auth";
import { getErrorMessage } from "@/lib/errors";
import type { Department, Role } from "@/types/domain";

import { employeesApi } from "../api/employeesApi";
import {
  createEmployeeSchema,
  type CreateEmployeeFormValues,
} from "../schemas";
import type { CreatedEmployee } from "../types";

const ROLE_CHOICES = (Object.keys(ROLE_LABELS) as Role[]).map((role) => ({
  value: role,
  label: ROLE_LABELS[role],
}));

/**
 * Naujo darbuotojo forma. Admin renkasi padalinį ir rolę; vadovas kuria
 * tik darbuotojus savo padalinyje.
 */
export function CreateEmployeeForm({
  onCreated,
}: {
  onCreated: (employee: CreatedEmployee) => void;
}) {
  const { user, department } = useSession();
  const isAdmin = user.role === "admin";
  const [departments, setDepartments] = useState<Department[]>([]);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    employeesApi
      .listDepartments()
      .then(setDepartments)
      .catch((error) => setServerError(getErrorMessage(error)));
  }, [isAdmin]);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<CreateEmployeeFormValues>({
    resolver: zodResolver(createEmployeeSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      position: "",
      role: "employee",
      departmentId: isAdmin ? "" : department.id,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      onCreated(await employeesApi.create(values));
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <View className="gap-4">
      {serverError && <Alert message={serverError} />}

      <FormTextField
        control={control}
        name="firstName"
        label="Vardas"
        placeholder="Vardenis"
        autoComplete="off"
        returnKeyType="next"
      />
      <FormTextField
        control={control}
        name="lastName"
        label="Pavardė"
        placeholder="Pavardenis"
        autoComplete="off"
        returnKeyType="next"
      />
      <FormTextField
        control={control}
        name="email"
        label="Darbo el. paštas"
        placeholder="vardas@imone.lt"
        icon="mail-outline"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="off"
        returnKeyType="next"
      />
      <FormTextField
        control={control}
        name="position"
        label="Pareigos"
        placeholder="pvz. Pardavimų vadybininkas"
        returnKeyType="done"
      />

      {isAdmin ? (
        <>
          <FormChoiceField
            control={control}
            name="departmentId"
            label="Padalinys"
            choices={departments.map((d) => ({ value: d.id, label: d.name }))}
          />
          <FormChoiceField
            control={control}
            name="role"
            label="Rolė"
            choices={ROLE_CHOICES}
          />
        </>
      ) : (
        <Card className="gap-1">
          <Text className="font-display text-[12px] uppercase tracking-label text-ink-subtle">
            Padalinys ir rolė
          </Text>
          <Text className="text-base text-ink">
            {department.name} · {ROLE_LABELS.employee}
          </Text>
        </Card>
      )}

      <Button
        title="Sukurti paskyrą"
        loading={isSubmitting}
        onPress={() => onSubmit()}
        className="mt-2"
      />
    </View>
  );
}
