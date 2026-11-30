import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { FormChoiceField } from "@/components/form/FormChoiceField";
import { FormDateField } from "@/components/form/FormDateField";
import { FormSelectField } from "@/components/form/FormSelectField";
import { FormTextField } from "@/components/form/FormTextField";
import { Alert, Button, Card } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { CURRENCIES } from "@/constants/currencies";
import { EXPENSE_CATEGORY_LABELS } from "@/constants/trips";
import { useSession } from "@/features/auth";
import { getErrorMessage } from "@/lib/errors";
import { fetchEcbRate, toEur } from "@/lib/exchangeRates";
import type { ExpenseCategory, TripRequest } from "@/types/domain";
import { todayIso } from "@/utils/date";

import { expensesApi } from "../api/expensesApi";
import { formatMoney } from "../format";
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
    setValue,
    formState: { isSubmitting },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      category: undefined,
      categoryOther: "",
      amount: "",
      // Dažniausiai išlaida būna komandiruotės metu
      spentOn: todayIso() < trip.startDate ? trip.startDate : todayIso(),
      description: "",
      currency: "EUR",
      rate: "",
    },
  });

  // Užsienio valiuta (F-07): ECB kursas išlaidos dienai, galima pataisyti
  const [currency, spentOn, amountText, rateText, category] = useWatch({
    control,
    name: ["currency", "spentOn", "amount", "rate", "category"],
  });
  const [rateInfo, setRateInfo] = useState<string | null>(null);
  const currencyOptions = useMemo(
    () =>
      CURRENCIES.map((c) => ({
        value: c.code,
        label: `${c.code} — ${c.name}`,
      })),
    [],
  );

  useEffect(() => {
    if (currency === "EUR" || !spentOn) return;
    let alive = true;
    fetchEcbRate(currency, spentOn)
      .then(({ rate, date }) => {
        if (!alive) return;
        setValue("rate", String(rate).replace(".", ","), {
          shouldValidate: true,
        });
        setRateInfo(`ECB kursas ${date}`);
      })
      .catch(() => {
        if (alive)
          setRateInfo("Kurso gauti nepavyko — įveskite jį ranka (lb.lt).");
      });
    return () => {
      alive = false;
    };
  }, [currency, spentOn, setValue]);

  const foreign = currency !== "EUR";
  const original = parseMoney(amountText ?? "");
  const rate = Number((rateText ?? "").replace(",", "."));
  const eur =
    foreign && original && Number.isFinite(rate) && rate > 0
      ? toEur(original, rate)
      : null;

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await expensesApi.create({
        tripId: trip.id,
        organizationId: organization.id,
        category: values.category,
        categoryOther: values.categoryOther,
        amount:
          values.currency === "EUR"
            ? parseMoney(values.amount)!
            : toEur(
                parseMoney(values.amount)!,
                Number(values.rate.replace(",", ".")),
              ),
        foreign:
          values.currency === "EUR"
            ? null
            : {
                currency: values.currency,
                amount: parseMoney(values.amount)!,
                rate: Number(values.rate.replace(",", ".")),
              },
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
      {category === "other" && (
        <FormTextField
          control={control}
          name="categoryOther"
          label="Kokia tai išlaida?"
          placeholder="pvz. Ryšys, bagažas, spausdinimas"
          icon="pricetag-outline"
          maxLength={60}
        />
      )}
      <FormSelectField
        control={control}
        name="currency"
        label="Valiuta"
        options={currencyOptions}
        icon="swap-horizontal-outline"
      />
      <FormTextField
        control={control}
        name="amount"
        label={foreign ? `Suma, ${currency}` : "Suma, €"}
        placeholder="pvz. 25,90"
        icon="cash-outline"
        keyboardType="decimal-pad"
      />
      <FormDateField control={control} name="spentOn" label="Data" />
      {foreign && (
        <>
          <FormTextField
            control={control}
            name="rate"
            label={`Kursas: 1 € = ? ${currency}`}
            placeholder="pvz. 1,0990"
            icon="trending-up-outline"
            keyboardType="decimal-pad"
            hint={rateInfo ?? "Gaunamas ECB kursas…"}
          />
          {eur !== null && (
            <Alert
              tone="info"
              message={`Bus įskaityta: ${formatMoney(eur)} (${amountText} ${currency} ÷ ${rateText})`}
            />
          )}
        </>
      )}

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
