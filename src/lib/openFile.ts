import { Linking } from "react-native";

import { AppError } from "@/lib/errors";

/**
 * Atidaro failą (PDF, Word ir pan.) pagal laikiną nuorodą — telefone
 * naršyklėje ar peržiūros programoje, naršyklėje — naujame skirtuke.
 */
export async function openFile(url: string): Promise<void> {
  try {
    await Linking.openURL(url);
  } catch {
    throw new AppError("NOT_FOUND");
  }
}
