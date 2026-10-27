import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Image, Platform, Pressable, Text, View } from "react-native";

import { Alert, Button } from "@/components/ui";

export type PickedReceipt = { uri: string; mimeType?: string | null };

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

  return (
    <View className="gap-1.5">
      <Text className="text-sm font-medium text-ink">Kvitas</Text>
      {error && <Alert message={error} />}

      {value ? (
        <View className="gap-2">
          <Image
            source={{ uri: value.uri }}
            accessibilityLabel="Kvito nuotrauka"
            className="h-56 w-full rounded-2xl bg-surface-muted"
            resizeMode="contain"
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => onChange(null)}
            className="flex-row items-center gap-1 self-start py-1"
          >
            <Ionicons name="trash-outline" size={16} color="#DC2626" />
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
    </View>
  );
}
