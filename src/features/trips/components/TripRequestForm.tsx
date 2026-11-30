import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { View } from "react-native";
import { Text } from "@/components/ui/Text";

import { FormChoiceField } from "@/components/form/FormChoiceField";
import { FormDateField } from "@/components/form/FormDateField";
import { FormSelectField } from "@/components/form/FormSelectField";
import { FormSwitchField } from "@/components/form/FormSwitchField";
import { FormTextField } from "@/components/form/FormTextField";
import { Alert, Button } from "@/components/ui";
import { TRANSPORT_LABELS } from "@/constants/trips";
import { useSession } from "@/features/auth";
import { useTripCostLimit } from "@/features/budgets/hooks/useBudget";
import { getErrorMessage } from "@/lib/errors";
import type { TransportType, TripRequest } from "@/types/domain";
import { todayIso } from "@/utils/date";

import { tripsApi } from "../api/tripsApi";
import { formatMoney } from "../format";
import { usePerDiemRates } from "../hooks/usePerDiemRates";
import { calculatePerDiem } from "../perDiem";
import {
  DESCRIPTION_MIN_LENGTH,
  parseMoney,
  tripRequestSchema,
  type TripRequestFormValues,
} from "../schemas";

const TRANSPORT_CHOICES = (
  Object.keys(TRANSPORT_LABELS) as TransportType[]
).map((value) => ({ value, label: TRANSPORT_LABELS[value] }));

function Section({ title }: { title: string }) {
  return (
    <Text className="font-display mt-4 text-[13px] uppercase tracking-label text-ink-muted">
      {title}
    </Text>
  );
}

const moneyText = (value: number | null) =>
  value === null ? "" : value.toFixed(2).replace(".", ",");

/** Redaguojant — forma užpildoma esamo prašymo duomenimis. */
function defaultsFor(trip?: TripRequest): TripRequestFormValues {
  if (!trip) {
    return {
      destination: "",
      country: "Lietuva",
      purpose: "",
      description: "",
      hostOrganization: "",
      expectedResults: "",
      startDate: "",
      endDate: "",
      transports: [],
      transportOther: "",
      accommodationNeeded: false,
      advanceNeeded: false,
      substitute: "",
      costTransport: "",
      costAccommodation: "",
      costOther: "",
      notes: "",
    };
  }
  return {
    destination: trip.destination,
    country: trip.country,
    purpose: trip.purpose,
    description: trip.description,
    hostOrganization: trip.hostOrganization,
    expectedResults: trip.expectedResults,
    startDate: trip.startDate,
    endDate: trip.endDate,
    transports: trip.transports,
    transportOther: trip.transportOther,
    accommodationNeeded: trip.accommodationNeeded,
    advanceNeeded: trip.advanceNeeded,
    substitute: trip.substitute,
    costTransport: moneyText(trip.costTransport),
    costAccommodation: moneyText(trip.costAccommodation),
    costOther: moneyText(trip.costOther),
    notes: trip.notes,
  };
}

/**
 * Komandiruotės prašymo forma (SR-01). Su `trip` — esamo prašymo
 * taisymas ir pateikimas iš naujo (F-02).
 */
export function TripRequestForm({
  trip,
  onSubmitted,
}: {
  trip?: TripRequest;
  onSubmitted: () => void;
}) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<TripRequestFormValues>({
    resolver: zodResolver(tripRequestSchema),
    defaultValues: defaultsFor(trip),
  });

  const today = todayIso();
  // Pabaigos kalendoriuje negalima pasirinkti dienos prieš pradžią
  const startDate = useWatch({ control, name: "startDate" });
  const descriptionLength = useWatch({ control, name: "description" }).trim()
    .length;

  const rates = usePerDiemRates();
  const countryOptions = useMemo(
    () =>
      (rates ?? []).map((r) => ({
        value: r.country,
        label: r.country,
        hint: formatMoney(r.amount),
      })),
    [rates],
  );
  const transports = useWatch({ control, name: "transports" });
  const [country, endDate] = useWatch({
    control,
    name: ["country", "endDate"],
  });
  // Įspėjimas, jei planuotos išlaidos viršija įmonės limitą (F-03)
  const { organization } = useSession();
  const costLimit = useTripCostLimit(organization.id);
  const costs = useWatch({
    control,
    name: ["costTransport", "costAccommodation", "costOther"],
  });
  const plannedTotal = costs.reduce((sum, v) => {
    const n = parseMoney(v ?? "");
    return n !== null && Number.isFinite(n) ? sum + n : sum;
  }, 0);
  const perDiem =
    startDate && endDate && endDate >= startDate
      ? calculatePerDiem(
          {
            country,
            startDate,
            endDate,
            perDiemDays: null,
            perDiemRate: null,
            perDiemAmount: null,
          },
          rates,
        )
      : null;

  const onSubmit = handleSubmit(
    async ({ costTransport, costAccommodation, costOther, ...values }) => {
      setServerError(null);
      try {
        const input = {
          ...values,
          costTransport: parseMoney(costTransport),
          costAccommodation: parseMoney(costAccommodation),
          costOther: parseMoney(costOther),
        };
        if (trip) await tripsApi.resubmit(trip.id, input);
        else await tripsApi.create(input);
        onSubmitted();
      } catch (error) {
        setServerError(getErrorMessage(error));
      }
    },
  );

  return (
    <View className="gap-4">
      {serverError && <Alert message={serverError} />}

      <Section title="Kur ir kada" />
      <FormTextField
        control={control}
        name="destination"
        label="Miestas"
        placeholder="pvz. Ryga"
        icon="location-outline"
        returnKeyType="next"
      />
      {rates ? (
        <FormSelectField
          control={control}
          name="country"
          label="Šalis"
          icon="flag-outline"
          options={countryOptions}
          hint="Pagal šalį skaičiuojami dienpinigiai"
        />
      ) : (
        // Normos dar neįkeltos (pvz. nėra ryšio) — galima įvesti ranka
        <FormTextField
          control={control}
          name="country"
          label="Šalis"
          placeholder="pvz. Latvija"
          icon="flag-outline"
        />
      )}
      <FormDateField
        control={control}
        name="startDate"
        label="Išvykimo data"
        minimumDate={today}
      />
      <FormDateField
        control={control}
        name="endDate"
        label="Grįžimo data"
        minimumDate={startDate || today}
        // Kalendoriuje paryškinamas visas komandiruotės laikotarpis
        rangeStart={startDate || undefined}
      />
      {perDiem && (
        <Alert
          tone="info"
          message={`Dienpinigiai: ${perDiem.days} d. × ${formatMoney(perDiem.rate)} = ${formatMoney(perDiem.amount)} (maksimali norma)`}
        />
      )}

      <Section title="Komandiruotės aprašymas" />
      <FormTextField
        control={control}
        name="purpose"
        label="Tikslas (trumpai)"
        placeholder="pvz. Derybos dėl sutarties su UAB Rigas Trans"
        maxLength={120}
      />
      <FormTextField
        control={control}
        name="description"
        label="Išsamus aprašymas"
        placeholder="Ką veiksite kiekvieną dieną, su kuo susitiksite, kodėl reikalinga būtent ši kelionė…"
        hint={
          descriptionLength < DESCRIPTION_MIN_LENGTH
            ? `Bent ${DESCRIPTION_MIN_LENGTH} simbolių (dabar ${descriptionLength})`
            : `${descriptionLength} simbolių`
        }
        multiline
      />
      <FormTextField
        control={control}
        name="hostOrganization"
        label="Priimanti organizacija / klientas (nebūtina)"
        placeholder="pvz. SIA Rigas Trans"
        icon="business-outline"
      />
      <FormTextField
        control={control}
        name="expectedResults"
        label="Laukiami rezultatai (nebūtina)"
        placeholder="pvz. Pasirašyta 2027 m. tiekimo sutartis"
        multiline
      />

      <Section title="Kelionė ir apgyvendinimas" />
      <FormChoiceField
        control={control}
        name="transports"
        label="Transportas (galima keli)"
        multiple
        choices={TRANSPORT_CHOICES}
      />
      {transports?.includes("other") && (
        <FormTextField
          control={control}
          name="transportOther"
          label="Koks kitas transportas?"
          placeholder="pvz. Keltas, nuomotas automobilis"
          icon="create-outline"
          maxLength={100}
        />
      )}
      <FormSwitchField
        control={control}
        name="accommodationNeeded"
        label="Reikia apgyvendinimo"
        hint="Viešbutis ar kitas nakvynės būdas"
      />

      <Section title="Numatomos išlaidos, € (nebūtina)" />
      <FormTextField
        control={control}
        name="costTransport"
        label="Kelionė"
        placeholder="pvz. 180"
        icon="car-outline"
        keyboardType="decimal-pad"
      />
      <FormTextField
        control={control}
        name="costAccommodation"
        label="Apgyvendinimas"
        placeholder="pvz. 240"
        icon="bed-outline"
        keyboardType="decimal-pad"
      />
      <FormTextField
        control={control}
        name="costOther"
        label="Kitos išlaidos"
        placeholder="pvz. 50"
        icon="cash-outline"
        keyboardType="decimal-pad"
      />
      {costLimit !== null && plannedTotal > costLimit && (
        <Alert
          tone="warning"
          message={`Planuota ${formatMoney(plannedTotal)} — viršija įmonės vienos komandiruotės limitą ${formatMoney(costLimit)}. Prašymą pateikti galima, bet vadovas matys įspėjimą.`}
        />
      )}
      <FormSwitchField
        control={control}
        name="advanceNeeded"
        label="Prašau avanso"
        hint="Išlaidų dalis išmokama prieš kelionę"
      />

      <Section title="Kita" />
      <FormTextField
        control={control}
        name="substitute"
        label="Kas pavaduos (nebūtina)"
        placeholder="pvz. Rūta Kazlauskienė"
        icon="people-outline"
      />
      <FormTextField
        control={control}
        name="notes"
        label="Pastabos (nebūtina)"
        placeholder="Papildoma informacija vadovui"
        multiline
      />

      <Button
        title={trip ? "Pateikti iš naujo" : "Pateikti prašymą"}
        loading={isSubmitting}
        onPress={() => onSubmit()}
        className="mt-4"
      />
    </View>
  );
}
