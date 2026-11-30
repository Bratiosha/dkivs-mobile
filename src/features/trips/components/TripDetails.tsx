import type { ReactNode } from "react";
import { View } from "react-native";
import { Text } from "@/components/ui/Text";

import { Badge, Card } from "@/components/ui";
import { formatTransports, TRIP_STATUS_LABELS } from "@/constants/trips";
import type { TripRequest } from "@/types/domain";
import { daysBetween, formatDateRange } from "@/utils/date";
import { getFullName } from "@/utils/user";

import { formatDateTime, formatMoney, STATUS_TONES } from "../format";
import { usePerDiemRates } from "../hooks/usePerDiemRates";
import { calculatePerDiem } from "../perDiem";

function Field({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <View className="gap-0.5">
      <Text className="font-display text-[12px] uppercase tracking-label text-ink-subtle">
        {label}
      </Text>
      <Text className="text-base leading-6 text-ink">{value}</Text>
    </View>
  );
}

function SectionCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View className="gap-2">
      <Text className="font-display text-[13px] uppercase tracking-label text-ink-muted">
        {title}
      </Text>
      <Card className="gap-4">{children}</Card>
    </View>
  );
}

const money = (value: number | null) =>
  value === null ? "" : formatMoney(value);
const yesNo = (value: boolean) => (value ? "Taip" : "Ne");

/** Visa prašymo informacija — matoma darbuotojui ir tvirtinančiam vadovui. */
export function TripDetails({ trip }: { trip: TripRequest }) {
  const days = daysBetween(trip.startDate, trip.endDate);
  const hasCosts = trip.estimatedCost !== null;
  const perDiem = calculatePerDiem(trip, usePerDiemRates());

  return (
    <View className="gap-5">
      <View className="gap-2">
        <View className="flex-row items-center justify-between gap-3">
          <Badge
            label={TRIP_STATUS_LABELS[trip.status]}
            tone={STATUS_TONES[trip.status]}
          />
          <Text selectable className="font-mono text-[13px] text-ink-muted">
            Nr. {trip.regNumber}
          </Text>
        </View>
        <Text className="font-display text-[34px] font-bold uppercase leading-9 tracking-wide text-ink">
          {trip.destination}, {trip.country}
        </Text>
        <Text className="text-base text-ink-muted">
          {formatDateRange(trip.startDate, trip.endDate)} · {days} d.
        </Text>
      </View>

      {trip.status !== "pending" && trip.status !== "cancelled" && (
        <SectionCard title="Sprendimas">
          <Field
            label={
              trip.status === "approved"
                ? "Patvirtino"
                : trip.status === "returned"
                  ? "Grąžino tikslinti"
                  : "Atmetė"
            }
            value={trip.decidedBy ? getFullName(trip.decidedBy) : ""}
          />
          <Field
            label="Kada"
            value={trip.decidedAt ? formatDateTime(trip.decidedAt) : ""}
          />
          <Field label="Komentaras" value={trip.decisionComment ?? ""} />
          {trip.firstApprovedBy && (
            <Field
              label="1 žingsnis — patvirtino"
              value={`${getFullName(trip.firstApprovedBy)}${trip.firstApprovedAt ? `, ${formatDateTime(trip.firstApprovedAt)}` : ""}`}
            />
          )}
        </SectionCard>
      )}

      <SectionCard title="Darbuotojas">
        <Field label="Vardas, pavardė" value={getFullName(trip.employee)} />
        <Field label="Pareigos" value={trip.employee.position} />
        <Field label="Padalinys" value={trip.departmentName} />
        <Field label="Pavaduos" value={trip.substitute} />
        <Field label="Pateikta" value={formatDateTime(trip.createdAt)} />
      </SectionCard>

      <SectionCard title="Komandiruotė">
        <Field label="Tikslas" value={trip.purpose} />
        <Field label="Išsamus aprašymas" value={trip.description} />
        <Field label="Priimanti organizacija" value={trip.hostOrganization} />
        <Field label="Laukiami rezultatai" value={trip.expectedResults} />
      </SectionCard>

      <SectionCard title="Kelionė">
        <Field
          label="Transportas"
          value={formatTransports(trip.transports, trip.transportOther)}
        />
        <Field
          label="Reikia apgyvendinimo"
          value={yesNo(trip.accommodationNeeded)}
        />
      </SectionCard>

      <SectionCard title="Išlaidos">
        {hasCosts ? (
          <>
            <Field label="Kelionė" value={money(trip.costTransport)} />
            <Field
              label="Apgyvendinimas"
              value={money(trip.costAccommodation)}
            />
            <Field label="Kitos" value={money(trip.costOther)} />
            <Field label="Iš viso" value={money(trip.estimatedCost)} />
          </>
        ) : (
          <Field label="Numatomos išlaidos" value="Nenurodyta" />
        )}
        {perDiem && (
          <Field
            label={
              perDiem.locked ? "Dienpinigiai" : "Dienpinigiai (maks. norma)"
            }
            value={`${perDiem.days} d. × ${formatMoney(perDiem.rate)} = ${formatMoney(perDiem.amount)}${perDiem.usedFallback ? " (kita valstybė)" : ""}`}
          />
        )}
        <Field label="Prašo avanso" value={yesNo(trip.advanceNeeded)} />
      </SectionCard>

      {trip.notes !== "" && (
        <SectionCard title="Pastabos">
          <Text className="text-base leading-6 text-ink">{trip.notes}</Text>
        </SectionCard>
      )}
    </View>
  );
}
