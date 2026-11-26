/** Naršyklėje: failas atsisiunčiamas. */
export async function shareFile(
  content: string | Uint8Array,
  fileName: string,
  mimeType: string,
): Promise<void> {
  // Blob reikalauja ArrayBuffer pagrindo — nukopijuojama į naują masyvą
  const part = typeof content === "string" ? content : content.slice();
  const url = URL.createObjectURL(new Blob([part], { type: mimeType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
