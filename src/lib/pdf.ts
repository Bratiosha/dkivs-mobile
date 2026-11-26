import { requireOptionalNativeModule } from "expo";
import { Directory, File, Paths } from "expo-file-system";

import { AppError } from "@/lib/errors";

/**
 * PDF telefone: HTML → PDF failas (expo-print) → dalijimosi langas
 * (expo-sharing): išsaugoti, siųsti el. paštu ir pan.
 * Web versija: pdf.web.ts.
 *
 * Moduliai įkeliami dinamiškai — senesniame build'e be jų programėlė
 * nenulūžta, o parodo klaidą.
 */
export async function sharePdf(html: string, fileName: string): Promise<void> {
  if (
    requireOptionalNativeModule("ExpoPrint") === null ||
    requireOptionalNativeModule("ExpoSharing") === null
  ) {
    throw new AppError("PDF_UNAVAILABLE");
  }
  const [Print, Sharing] = await Promise.all([
    import("expo-print"),
    import("expo-sharing"),
  ]);

  const { uri } = await Print.printToFileAsync({ html });
  // Suprantamas failo pavadinimas vietoj atsitiktinio
  const file = new File(uri);
  const target = new File(new Directory(Paths.cache), `${fileName}.pdf`);
  if (target.exists) target.delete();
  await file.move(target);

  await Sharing.shareAsync(target.uri, {
    mimeType: "application/pdf",
    UTI: "com.adobe.pdf",
    dialogTitle: fileName,
  });
}

/**
 * PDF atsisiuntimas telefone: sistemos spausdinimo langas su peržiūra, kur
 * galima pasirinkti „Išsaugoti kaip PDF“ (Android) arba spausdintuvą.
 */
export async function savePdf(html: string): Promise<void> {
  if (requireOptionalNativeModule("ExpoPrint") === null)
    throw new AppError("PDF_UNAVAILABLE");
  const Print = await import("expo-print");
  await Print.printAsync({ html });
}

/** Ar galima dalintis PDF failu (telefone — taip, naršyklėje — ne). */
export const canSharePdf = true;

/** Nuotrauka (pvz. kvitas pagal laikiną nuorodą) → data: URI įterpimui į PDF. */
export async function imageToDataUri(
  url: string,
  mimeType: string,
): Promise<string> {
  const file = await File.downloadFileAsync(url, new Directory(Paths.cache));
  try {
    return `data:${mimeType};base64,${await file.base64()}`;
  } finally {
    if (file.exists) file.delete();
  }
}
