import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Image, Platform, Pressable, View } from "react-native";
import { Text } from "@/components/ui/Text";

import { Alert, Button, FieldLabel } from "@/components/ui";
import { getErrorMessage } from "@/lib/errors";
import { pickDocument } from "@/lib/pickDocument";

export type PickedReceipt = {
  uri: string;
  mimeType?: string | null;
  /** PDF failo pavadinimas */
  name?: string | null;
};

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: "images",
  // Kvitui pakanka; mažesnis failas greičiau įsikelia
  quality: 0.6,
};

/** Kvito nuotrauka: nufotografuoti arba pasirinkti iš galerijos. */
export function ReceiptPicker({
  value,
  onChange,
}: {
  value: PickedReceipt | null;
  onChange: (receipt: PickedReceipt | null) => void;
}) {
  const [error, setError] = useState<string | null>(null);

  const take = async () => {
    setError(null);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted && Platform.OS !== "web") {
      setError(
        "Programėlė neturi leidimo naudoti kamerą. Įjunkite jį telefono nustatymuose arba pasirinkite nuotrauką iš galerijos.",
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync(PICKER_OPTIONS);
    if (!result.canceled) onChange(result.assets[0]);
  };

  const pick = async () => {
    setError(null);
    const result = await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
    if (!result.canceled) onChange(result.assets[0]);
  };

  // El. sąskaita, bilietas ir pan. (F-05)
  const pickPdf = async () => {
    setError(null);
    let file;
    try {
      file = await pickDocument("application/pdf");
    } catch (e) {
      setError(getErrorMessage(e));
      return;
    }
    if (!file) return;
    if (file.size && file.size > 10 * 1024 * 1024) {
      setError("PDF failas per didelis — daugiausia 10 MB.");
      return;
    }
    onChange({ uri: file.uri, mimeType: "application/pdf", name: file.name });
  };

  return (
    <View className="gap-1.5">
      <FieldLabel>Kvitas</FieldLabel>
      {error && <Alert message={error} />}

      {value?.mimeType === "application/pdf" ? (
        <View className="gap-2">
          <View className="flex-row items-center gap-3 rounded-xl border border-surface-border bg-surface-muted p-3">
            <Ionicons name="document-text-outline" size={28} color="#C8371E" />
            <Text className="flex-1 text-[15px] text-ink" numberOfLines={2}>
              {value.name ?? "Kvitas.pdf"}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => onChange(null)}
            className="flex-row items-center gap-1 self-start py-1"
          >
            <Ionicons name="trash-outline" size={16} color="#C8371E" />
            <Text className="text-sm font-medium text-danger-600">
              Pašalinti failą
            </Text>
          </Pressable>
        </View>
      ) : value ? (
        <View className="gap-2">
          <Image
            source={{ uri: value.uri }}
            accessibilityLabel="Kvito nuotrauka"
            // Dydis per style — className ant Image ne visur pritaikomas
            style={{
              width: "100%",
              height: 224,
              borderRadius: 12,
              backgroundColor: "#ECEFF3",
            }}
            resizeMode="contain"
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => onChange(null)}
            className="flex-row items-center gap-1 self-start py-1"
          >
            <Ionicons name="trash-outline" size={16} color="#C8371E" />
            <Text className="text-sm font-medium text-danger-600">
              Pašalinti nuotrauką
            </Text>
          </Pressable>
        </View>
      ) : (
        <View className="flex-row gap-3">
          <Button
            title="Fotografuoti"
            variant="secondary"
            onPress={take}
            className="flex-1"
          />
          <Button
            title="Iš galerijos"
            variant="secondary"
            onPress={pick}
            className="flex-1"
          />
        </View>
      )}
      {!value && (
        <Button title="Įkelti PDF" variant="ghost" onPress={pickPdf} />
      )}
    </View>
  );
}
