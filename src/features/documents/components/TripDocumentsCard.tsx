import { useState } from "react";
import { View } from "react-native";

import { Alert, Button, Card } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { useSession } from "@/features/auth";
import { useReportDeadlineDays } from "@/features/deadlines";
import { calculatePerDiem, usePerDiemRates } from "@/features/trips";
import { getErrorMessage } from "@/lib/errors";
import { sharePdf } from "@/lib/pdf";
import type { TripRequest } from "@/types/domain";

import { templatesApi } from "../api/templatesApi";
import { DOCUMENT_KIND_LABELS } from "../defaults";
import { buildDocumentHtml } from "../render";
import type { DocumentKind } from "../types";

const KINDS: DocumentKind[] = ["trip_order", "trip_certificate"];

/** Patvirtintos komandiruotės dokumentai iš įmonės šablonų (F-19, F-20). */
export function TripDocumentsCard({ trip }: { trip: TripRequest }) {
  const { organization } = useSession();
  const rates = usePerDiemRates();
  const reportDeadlineDays = useReportDeadlineDays(organization.id);
  const [busy, setBusy] = useState<DocumentKind | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generate = async (kind: DocumentKind) => {
    setError(null);
    setBusy(kind);
    try {
      const template = await templatesApi.get(organization.id, kind);
      const html = buildDocumentHtml(template.title, template.body, {
        trip,
        organization,
        perDiem: calculatePerDiem(trip, rates),
        reportDeadlineDays,
      });
      const prefix = kind === "trip_order" ? "Isakymas" : "Pazymejimas";
      await sharePdf(html, `${prefix}-${trip.regNumber}`);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <View className="gap-2">
      <Text className="font-display text-[13px] uppercase tracking-label text-ink-muted">
        Dokumentai
      </Text>
      <Card className="gap-3">
        <Text className="text-sm leading-5 text-ink-muted">
          Sugeneruojami iš įmonės šablonų su šios komandiruotės duomenimis.
        </Text>
        {error && <Alert message={error} />}
        {KINDS.map((kind) => (
          <Button
            key={kind}
            title={`${DOCUMENT_KIND_LABELS[kind]} (PDF)`}
            variant="secondary"
            loading={busy === kind}
            disabled={busy !== null}
            onPress={() => generate(kind)}
          />
        ))}
      </Card>
    </View>
  );
}
