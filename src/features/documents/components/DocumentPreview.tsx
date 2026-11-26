import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Alert, Button } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { getErrorMessage } from "@/lib/errors";
import { canSharePdf, savePdf, sharePdf } from "@/lib/pdf";

import { documentToHtml, type DocumentModel } from "../render";

// Dokumentas atrodo kaip popierius — serifinis šriftas kaip PDF
const SERIF = { fontFamily: "serif" } as const;
const SERIF_BOLD = { fontFamily: "serif", fontWeight: "bold" } as const;

/** Dokumento „lapas“ — tas pats turinys, kaip PDF faile. */
export function DocumentPaper({ doc }: { doc: DocumentModel }) {
  return (
    <View
      className="rounded-md bg-white"
      style={{
        paddingHorizontal: 22,
        paddingVertical: 26,
        borderWidth: 1,
        borderColor: "#D8DDE5",
      }}
    >
      {doc.sections.map((section, i) =>
        section.kind === "signatures" ? (
          <View key={i} className="mt-8 flex-row gap-6">
            {section.signers.map((s) => (
              <View key={s.role} className="flex-1">
                <View
                  style={{
                    height: 30,
                    borderBottomWidth: 1,
                    borderColor: "#0E1726",
                  }}
                />
                <Text style={SERIF} className="mt-1 text-[13px] text-ink">
                  {s.role}
                  {s.name ? ` — ${s.name}` : ""}
                </Text>
                <Text style={SERIF} className="text-[11px] text-ink-subtle">
                  (parašas, data)
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <View key={i} className="mb-3">
            {section.lines.map((line, j) =>
              line.kind === "h1" ? (
                <Text
                  key={j}
                  style={[
                    SERIF_BOLD,
                    { borderBottomWidth: 1, borderColor: "#0E1726" },
                  ]}
                  className="mb-3 pb-1.5 text-center text-[15px] uppercase text-ink"
                >
                  {line.text}
                </Text>
              ) : line.kind === "h2" ? (
                <Text
                  key={j}
                  style={SERIF_BOLD}
                  className="text-center text-[14px] text-ink"
                >
                  {line.text}
                </Text>
              ) : (
                <Text
                  key={j}
                  style={SERIF}
                  className="text-[14px] leading-[21px] text-ink"
                >
                  {line.text}
                </Text>
              ),
            )}
          </View>
        ),
      )}
      <Text className="mt-6 text-center text-[10px] text-ink-subtle">
        {doc.footer}
      </Text>
    </View>
  );
}

/**
 * Peržiūra per visą ekraną: pirmiausia matyti dokumentas, tada —
 * atsisiųsti PDF arba persiųsti (el. paštu, žinute ir pan.).
 */
export function DocumentPreviewModal({
  doc,
  fileName,
  onClose,
}: {
  /** null — uždaryta */
  doc: DocumentModel | null;
  fileName: string;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState<"save" | "share" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: "save" | "share") => {
    if (!doc) return;
    setError(null);
    setBusy(action);
    try {
      const html = documentToHtml(doc);
      await (action === "save" ? savePdf(html) : sharePdf(html, fileName));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const close = () => {
    setError(null);
    onClose();
  };

  return (
    <Modal
      visible={doc !== null}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={close}
    >
      <SafeAreaView className="flex-1 bg-surface-muted">
        <View className="flex-row items-center justify-between border-b border-surface-border bg-surface px-4 py-3">
          <Text
            className="font-display flex-1 text-[17px] uppercase tracking-wide text-ink"
            numberOfLines={1}
          >
            {doc?.title}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Uždaryti peržiūrą"
            hitSlop={12}
            onPress={close}
            className="ml-3 flex-row items-center gap-1"
          >
            <Ionicons name="close" size={22} color="#0D2B4E" />
            <Text className="text-base font-medium text-brand-600">
              Uždaryti
            </Text>
          </Pressable>
        </View>

        <ScrollView contentContainerClassName="p-4">
          {doc && <DocumentPaper doc={doc} />}
        </ScrollView>

        <View className="gap-2 border-t border-surface-border bg-surface px-4 py-3">
          {error && <Alert message={error} />}
          <View className="flex-row gap-2">
            <Button
              title="Atsisiųsti PDF"
              className="flex-1"
              loading={busy === "save"}
              disabled={busy !== null}
              onPress={() => run("save")}
            />
            {canSharePdf && (
              <Button
                title="Persiųsti"
                variant="secondary"
                className="flex-1"
                loading={busy === "share"}
                disabled={busy !== null}
                onPress={() => run("share")}
              />
            )}
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
