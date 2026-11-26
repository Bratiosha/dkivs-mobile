import { AppError } from "@/lib/errors";

/**
 * Naršyklėje: ataskaita atidaroma naujame lange ir iškviečiamas spausdinimo
 * langas — ten galima pasirinkti „Išsaugoti kaip PDF“.
 * (expo-print naršyklėje spausdina tik dabartinį puslapį.)
 */
export async function sharePdf(html: string, fileName: string): Promise<void> {
  const win = window.open("", "_blank");
  if (!win) throw new AppError("PDF_UNAVAILABLE");
  win.document.open();
  win.document.write(html);
  win.document.title = fileName;
  win.document.close();
  // Palaukti, kol įsikels kvitų nuotraukos
  win.onload = () => {
    win.focus();
    win.print();
  };
}

/** Naršyklėje atsisiuntimas — tas pats spausdinimo langas („Išsaugoti kaip PDF“). */
export const savePdf = (html: string) => sharePdf(html, "Dokumentas");

/** Naršyklėje PDF failu dalintis negalima — tik atsisiųsti. */
export const canSharePdf = false;

/** Nuotrauka → data: URI (kad veiktų ir atidarius ataskaitą vėliau). */
export async function imageToDataUri(url: string): Promise<string> {
  const blob = await fetch(url).then((res) => res.blob());
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
