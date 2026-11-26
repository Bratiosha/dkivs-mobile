import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";

import { Alert, Button, Card } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { useSession } from "@/features/auth";
import { formatDateTime } from "@/features/trips/format";
import { getErrorMessage } from "@/lib/errors";
import { openFile } from "@/lib/openFile";
import type { TripRequest } from "@/types/domain";
import {
  ATTACHMENT_MIME_TYPES,
  formatBytes,
  isImage,
  isPdf,
  mimeForName,
} from "@/utils/files";

import { attachmentsApi, MAX_ATTACHMENT_BYTES } from "../api/attachmentsApi";
import type { TripAttachment } from "../types";

const iconFor = (a: TripAttachment) =>
  isPdf(a.mimeType)
    ? ("document-text-outline" as const)
    : isImage(a.mimeType)
      ? ("image-outline" as const)
      : ("document-attach-outline" as const);

function AttachmentRow({
  attachment,
  canDelete,
  onDelete,
}: {
  attachment: TripAttachment;
  canDelete: boolean;
  onDelete: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <View className="gap-2 border-b border-surface-border pb-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Atidaryti ${attachment.fileName}`}
        disabled={!attachment.url}
        onPress={() =>
          attachment.url && openFile(attachment.url).catch(() => undefined)
        }
        className="flex-row items-center gap-3 active:opacity-70"
      >
        <View className="h-11 w-11 items-center justify-center rounded-lg bg-brand-50">
          <Ionicons name={iconFor(attachment)} size={22} color="#0D2B4E" />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="text-[15px] font-medium text-ink" numberOfLines={2}>
            {attachment.fileName}
          </Text>
          <Text className="font-mono text-[12px] text-ink-subtle">
            {formatBytes(attachment.sizeBytes)} ·{" "}
            {formatDateTime(attachment.createdAt)} · {attachment.uploadedByName}
          </Text>
        </View>
        {canDelete && !confirming && (
          <Pressable
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Ištrinti priedą"
            onPress={() => setConfirming(true)}
          >
            <Ionicons name="trash-outline" size={19} color="#C8371E" />
          </Pressable>
        )}
      </Pressable>
      {confirming && (
        <View className="flex-row gap-2">
          <Button
            title="Atšaukti"
            variant="ghost"
            className="flex-1"
            onPress={() => setConfirming(false)}
          />
          <Button
            title="Ištrinti"
            variant="danger"
            className="flex-1"
            loading={busy}
            onPress={async () => {
              setBusy(true);
              await onDelete();
              setBusy(false);
              setConfirming(false);
            }}
          />
        </View>
      )}
    </View>
  );
}

/** Komandiruotės priedai: PDF, nuotraukos, Word, Excel (F-05). */
export function TripAttachments({ trip }: { trip: TripRequest }) {
  const { user, organization } = useSession();
  const [items, setItems] = useState<TripAttachment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const canUpload = trip.status !== "cancelled" && trip.status !== "rejected";

  const load = useCallback(async () => {
    try {
      setItems(await attachmentsApi.listForTrip(trip.id));
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }, [trip.id]);

  // Nuorodos galioja ribotai — atnaujinama grįžus į ekraną
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const pick = async () => {
    setError(null);
    const result = await DocumentPicker.getDocumentAsync({
      type: ATTACHMENT_MIME_TYPES,
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (asset.size && asset.size > MAX_ATTACHMENT_BYTES) {
      setError("Failas per didelis — daugiausia 20 MB.");
      return;
    }
    setUploading(true);
    try {
      await attachmentsApi.upload({
        tripId: trip.id,
        organizationId: organization.id,
        employeeId: user.id,
        file: {
          uri: asset.uri,
          name: asset.name,
          mimeType: asset.mimeType ?? mimeForName(asset.name),
          size: asset.size ?? 0,
        },
      });
      await load();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setUploading(false);
    }
  };

  const remove = async (a: TripAttachment) => {
    try {
      await attachmentsApi.remove(a);
      await load();
    } catch (e) {
      setError(getErrorMessage(e));
    }
  };

  // Nėra ką rodyti ir negalima pridėti
  if (items && items.length === 0 && !canUpload) return null;

  return (
    <View className="gap-2">
      <Text className="font-display text-[13px] uppercase tracking-label text-ink-muted">
        Priedai{items && items.length > 0 ? ` · ${items.length}` : ""}
      </Text>
      <Card className="gap-3">
        {error && <Alert message={error} />}
        {!items ? (
          !error && <ActivityIndicator color="#0D2B4E" />
        ) : items.length === 0 ? (
          <Text className="text-sm leading-5 text-ink-muted">
            Pridėkite kvietimą, darbotvarkę, bilietus ar kitus dokumentus (PDF,
            nuotraukos, Word, Excel — iki 20 MB).
          </Text>
        ) : (
          items.map((a) => (
            <AttachmentRow
              key={a.id}
              attachment={a}
              canDelete={a.uploadedById === user.id}
              onDelete={() => remove(a)}
            />
          ))
        )}
        {canUpload && (
          <Button
            title="Pridėti failą"
            variant="secondary"
            loading={uploading}
            onPress={pick}
          />
        )}
      </Card>
    </View>
  );
}
