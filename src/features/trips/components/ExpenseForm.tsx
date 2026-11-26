import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormChoiceField } from "@/components/form/FormChoiceField";
import { FormDateField } from "@/components/form/FormDateField";
import { FormTextField } from "@/components/form/FormTextField";
import { Alert, Button, Card } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { EXPENSE_CATEGORY_LABELS } from "@/constants/trips";
import { useSession } from "@/features/auth";
import { getErrorMessage } from "@/lib/errors";
import type { ExpenseCategory, TripRequest } from "@/types/domain";
import { todayIso } from "@/utils/date";

import { expensesApi } from "../api/expensesApi";
import { expenseSchema, parseMoney, type ExpenseFormValues } from "../schemas";
import { ReceiptPicker, type PickedReceipt } from "./ReceiptPicker";

const CATEGORY_CHOICES = (
  Object.keys(EXPENSE_CATEGORY_LABELS) as ExpenseCategory[]
).map((value) => ({ value, label: EXPENSE_CATEGORY_LABELS[value] }));

/** Faktinės išlaidos pridėjimas: kvito nuotrauka ir už ką mokėta. */
export function ExpenseForm({
  trip,
  onSaved,
  onCancel,
}: {
  trip: TripRequest;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { organization } = useSession();
  const [receipt, setReceipt] = useState<PickedReceipt | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      category: undefined,
      amount: "",
      // Dažniausiai išlaida būna komandiruotės metu
      spentOn: todayIso() < trip.startDate ? trip.startDate : todayIso(),
      description: "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await expensesApi.create({
        tripId: trip.id,
        organizationId: organization.id,
        category: values.category,
        amount: parseMoney(values.amount)!,
        spentOn: values.spentOn,
        description: values.description,
        receipt,
      });
      onSaved();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <Card className="gap-4">
      <Text className="font-display text-xl uppercase tracking-wide text-ink">
        Nauja išlaida
      </Text>
      {serverError && <Alert message={serverError} />}

      <ReceiptPicker value={receipt} onChange={setReceipt} />
      <FormTextField
        control={control}
        name="description"
        label="Už ką mokėta"
        placeholder="pvz. Taksi iš oro uosto į viešbutį"
        multiline
      />
      <FormChoiceField
        control={control}
        name="category"
        label="Kategorija"
        choices={CATEGORY_CHOICES}
      />
      <FormTextField
        control={control}
        name="amount"
        label="Suma, €"
        placeholder="pvz. 25,90"
        icon="cash-outline"
        keyboardType="decimal-pad"
      />
      <FormDateField control={control} name="spentOn" label="Data" />

      <Button
        title="Išsaugoti išlaidą"
        loading={isSubmitting}
        onPress={() => onSubmit()}
      />
      <Button
        title="Atšaukti"
        variant="ghost"
        disabled={isSubmitting}
        onPress={onCancel}
      />
    </Card>
  );
}
