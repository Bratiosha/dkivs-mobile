import { requireOptionalNativeModule } from "expo";

import { AppError } from "@/lib/errors";

export interface PickedDocument {
  uri: string;
  name: string;
  mimeType: string | null;
  size: number | null;
}

/**
 * Failo pasirinkimas (expo-document-picker). Modulis įkeliamas dinamiškai:
 * build'e be jo programėlė nenulūžta, o parodo klaidą.
 * Web versija: pickDocument.web.ts. null — naudotojas atšaukė.
 */
export async function pickDocument(
  type: string | string[],
): Promise<PickedDocument | null> {
  if (requireOptionalNativeModule("ExpoDocumentPicker") === null)
    throw new AppError("FILE_PICKER_UNAVAILABLE");
  const DocumentPicker = await import("expo-document-picker");
  const result = await DocumentPicker.getDocumentAsync({
    type,
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const a = result.assets[0];
  return {
    uri: a.uri,
    name: a.name,
    mimeType: a.mimeType ?? null,
    size: a.size ?? null,
  };
}
