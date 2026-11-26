import { Ionicons } from "@expo/vector-icons";
import { Redirect, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScreenTitle } from "@/components/layout/ScreenTitle";
import { Alert, Button, Card, TextField } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { useSession } from "@/features/auth";
import { useReportDeadlineDays } from "@/features/deadlines";
import {
  buildDocument,
  DocumentPreviewModal,
  DOCUMENT_KIND_LABELS,
  PLACEHOLDERS,
  SAMPLE_TRIP,
  templatesApi,
  unknownPlaceholders,
  type DocumentKind,
  type DocumentModel,
} from "@/features/documents";
import { getErrorMessage } from "@/lib/errors";
import { cn } from "@/utils/cn";

const KINDS: DocumentKind[] = ["trip_order", "trip_certificate"];

/** Dokumentų šablonų redaktorius (F-20) — tik administratoriui. */
export default function TemplatesScreen() {
  const router = useRouter();
  const { user, organization } = useSession();
  const reportDeadlineDays = useReportDeadlineDays(organization.id);
  const [kind, setKind] = useState<DocumentKind>("trip_order");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState<string | null>(null);
  const [custom, setCustom] = useState(false);
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [busy, setBusy] = useState<"save" | "reset" | null>(null);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(
    null,
  );

  const [reloadTick, setReloadTick] = useState(0);
  const [preview, setPreview] = useState<DocumentModel | null>(null);

  useEffect(() => {
    let alive = true;
    templatesApi
      .get(organization.id, kind)
      .then((t) => {
        if (!alive) return;
        setTitle(t.title);
        setBody(t.body);
        setCustom(t.custom);
        setSelection({ start: t.body.length, end: t.body.length });
      })
      .catch(
        (e) => alive && setMessage({ text: getErrorMessage(e), ok: false }),
      );
    return () => {
      alive = false;
    };
  }, [kind, organization.id, reloadTick]);

  const selectKind = (k: DocumentKind) => {
    if (k === kind) return;
    setBody(null);
    setMessage(null);
    setKind(k);
  };

  if (user.role !== "admin") return <Redirect href="/home" />;

  const back = () =>
    router.canGoBack() ? router.back() : router.replace("/profile");

  // Žyma įterpiama ten, kur stovi žymeklis
  const insert = (key: string) => {
    if (body === null) return;
    const tag = `{{${key}}}`;
    const next =
      body.slice(0, selection.start) + tag + body.slice(selection.end);
    const pos = selection.start + tag.length;
    setBody(next);
    setSelection({ start: pos, end: pos });
  };

  const run = async (
    action: "save" | "reset",
    fn: () => Promise<void>,
    success?: string,
  ) => {
    setBusy(action);
    setMessage(null);
    try {
      await fn();
      if (success) setMessage({ text: success, ok: true });
    } catch (e) {
      setMessage({ text: getErrorMessage(e), ok: false });
    } finally {
      setBusy(null);
    }
  };

  const unknown = body ? unknownPlaceholders(body) : [];

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface-muted">
      <ScrollView
        contentContainerClassName="flex-grow gap-5 px-6 py-6"
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          accessibilityRole="button"
          onPress={back}
          hitSlop={12}
          className="flex-row items-center gap-1 self-start"
        >
          <Ionicons name="chevron-back" size={20} color="#0D2B4E" />
          <Text className="text-base font-medium text-brand-600">Atgal</Text>
        </Pressable>

        <ScreenTitle title="Dokumentų šablonai" subtitle={organization.name} />

        <View className="-mt-3 flex-row flex-wrap gap-2">
          {KINDS.map((k) => (
            <Pressable
              key={k}
              accessibilityRole="tab"
              accessibilityState={{ selected: kind === k }}
              onPress={() => selectKind(k)}
              className={cn(
                "rounded-lg border px-3.5 py-2",
                kind === k
                  ? "border-brand-600 bg-brand-600"
                  : "border-surface-border bg-surface",
              )}
            >
              <Text
                className={cn(
                  "text-sm font-medium",
                  kind === k ? "text-white" : "text-ink",
                )}
              >
                {DOCUMENT_KIND_LABELS[k]}
              </Text>
            </Pressable>
          ))}
        </View>

        {body === null ? (
          <View className="items-center py-10">
            <ActivityIndicator color="#0D2B4E" />
          </View>
        ) : (
          <>
            <Alert
              tone="info"
              message={
                custom
                  ? "Naudojamas jūsų įmonės šablonas."
                  : "Naudojamas numatytasis šablonas. Pakeitę ir išsaugoję turėsite savo."
              }
            />
            <Card className="gap-3">
              <TextField
                label="Pavadinimas"
                value={title}
                onChangeText={setTitle}
                maxLength={200}
              />
              <TextField
                label="Tekstas"
                hint="„# “ — antraštė, „## “ — antraštė centre, tuščia eilutė — nauja pastraipa"
                value={body}
                onChangeText={setBody}
                selection={selection}
                onSelectionChange={(e) => setSelection(e.nativeEvent.selection)}
                multiline
                autoCapitalize="none"
                autoCorrect={false}
                className="min-h-80 font-mono text-[13px]"
              />
              {unknown.length > 0 && (
                <Alert
                  tone="warning"
                  message={`Nežinomos žymos: ${unknown.map((k) => `{{${k}}}`).join(", ")}`}
                />
              )}
            </Card>

            <View className="gap-2">
              <Text className="font-display text-[13px] uppercase tracking-label text-ink-muted">
                Žymos — paspauskite, kad įterptumėte
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {PLACEHOLDERS.map((p) => (
                  <Pressable
                    key={p.key}
                    accessibilityRole="button"
                    accessibilityLabel={`Įterpti ${p.label}`}
                    onPress={() => insert(p.key)}
                    className="rounded-full border border-surface-border bg-surface px-3 py-1.5 active:bg-brand-50"
                  >
                    <Text className="text-[13px] text-ink">{p.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {message && (
              <Alert
                tone={message.ok ? "info" : "danger"}
                message={message.text}
              />
            )}
            <Button
              title="Peržiūra su pavyzdžiu"
              variant="secondary"
              disabled={busy !== null}
              onPress={() =>
                setPreview(
                  buildDocument(title, body, {
                    trip: SAMPLE_TRIP,
                    organization,
                    perDiem: {
                      days: 3,
                      rate: 59,
                      amount: 177,
                      usedFallback: false,
                      locked: false,
                    },
                    reportDeadlineDays,
                  }),
                )
              }
            />
            <Button
              title="Išsaugoti šabloną"
              loading={busy === "save"}
              disabled={busy !== null || !title.trim() || !body.trim()}
              onPress={() =>
                run(
                  "save",
                  async () => {
                    await templatesApi.save(kind, title, body);
                    setCustom(true);
                  },
                  "Šablonas išsaugotas.",
                )
              }
            />
            {custom && (
              <Button
                title="Atkurti numatytąjį"
                variant="ghost"
                loading={busy === "reset"}
                disabled={busy !== null}
                onPress={() =>
                  run("reset", async () => {
                    await templatesApi.reset(kind);
                    setBody(null);
                    setReloadTick((t) => t + 1);
                  })
                }
              />
            )}
          </>
        )}
      </ScrollView>
      <DocumentPreviewModal
        doc={preview}
        fileName="Sablono-perziura"
        onClose={() => setPreview(null)}
      />
    </SafeAreaView>
  );
}
