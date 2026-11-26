import * as DocumentPicker from "expo-document-picker";

import type { PickedDocument } from "./pickDocument";

export type { PickedDocument } from "./pickDocument";

/** Naršyklėje veikia be native modulio. null — naudotojas atšaukė. */
export async function pickDocument(
  type: string | string[],
): Promise<PickedDocument | null> {
  const result = await DocumentPicker.getDocumentAsync({ type });
  if (result.canceled) return null;
  const a = result.assets[0];
  return {
    uri: a.uri,
    name: a.name,
    mimeType: a.mimeType ?? null,
    size: a.size ?? null,
  };
}
