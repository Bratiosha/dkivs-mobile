import { requireOptionalNativeModule } from "expo";
import { Directory, File, Paths } from "expo-file-system";

import { AppError } from "@/lib/errors";

/**
 * Failas (pvz. Excel) telefone: įrašomas į talpyklą ir atidaromas
 * dalijimosi langas (išsaugoti, el. paštas, Drive). Web versija: shareFile.web.ts.
 */
export async function shareFile(
  content: string | Uint8Array,
  fileName: string,
  mimeType: string,
): Promise<void> {
  if (requireOptionalNativeModule("ExpoSharing") === null) {
    throw new AppError("EXPORT_UNAVAILABLE");
  }
  const Sharing = await import("expo-sharing");

  const file = new File(new Directory(Paths.cache), fileName);
  if (file.exists) file.delete();
  file.create();
  await file.write(content);

  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: fileName });
}
