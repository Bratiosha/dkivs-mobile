import { useState } from "react";
import { View } from "react-native";
import { Text } from "@/components/ui/Text";

import { Alert, Button } from "@/components/ui";
import { useSession } from "@/features/auth";
import { getErrorMessage } from "@/lib/errors";
import { imageToDataUri, sharePdf } from "@/lib/pdf";
import type { TripExpense, TripRequest } from "@/types/domain";

import type { PerDiem } from "../perDiem";
import { isPdf } from "@/utils/files";
import { buildReportHtml } from "../report/buildReportHtml";

const MIME_BY_EXTENSION: Record<string, string> = {
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
};

const mimeFor = (path: string) =>
  MIME_BY_EXTENSION[path.split(".").pop()?.toLowerCase() ?? ""] ?? "image/jpeg";

/**
 * Avansinė apyskaita PDF formatu su visais kvitais. Telefone — dalijimosi
 * langas (išsaugoti, el. paštas), naršyklėje — spausdinimas / „Išsaugoti PDF“.
 */
export function ReportPdfButton({
  trip,
  expenses,
  perDiem,
}: {
  trip: TripRequest;
  expenses: TripExpense[];
  perDiem: PerDiem | null;
}) {
  const { organization } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missingReceipts, setMissingReceipts] = useState(0);

  const generate = async () => {
    setError(null);
    setBusy(true);
    try {
      // Kvitai įterpiami į PDF, kad dokumentas veiktų ir be interneto
      const receipts = new Map<string, string>();
      let missing = 0;
      await Promise.all(
        expenses.map(async (e) => {
          if (!e.receiptUrl || !e.receiptPath) return;
          // PDF kvito į HTML neįterpsi — jis pridedamas atskirai
          if (isPdf(e.receiptPath)) return;
          try {
            receipts.set(
              e.id,
              await imageToDataUri(e.receiptUrl, mimeFor(e.receiptPath)),
            );
          } catch {
            missing += 1;
          }
        }),
      );
      setMissingReceipts(missing);

      const html = buildReportHtml({
        trip,
        expenses,
        perDiem,
        organization,
        receipts,
      });
      const name = `Avansine-apyskaita-${trip.employee.lastName}-${trip.startDate}`;
      await sharePdf(html, name);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="gap-2">
      {error && <Alert message={error} />}
      {missingReceipts > 0 && (
        <Alert
          tone="info"
          message={`Nepavyko įkelti kvitų: ${missingReceipts}. Jie PDF pažymėti „Nepavyko įkelti“.`}
        />
      )}
      <Button
        title="Avansinė apyskaita (PDF)"
        variant="secondary"
        loading={busy}
        onPress={generate}
      />
      <Text className="text-center text-xs text-ink-subtle">
        Visos išlaidos, dienpinigiai ir kvitų nuotraukos viename dokumente
      </Text>
    </View>
  );
}
