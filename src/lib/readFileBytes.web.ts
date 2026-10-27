/** Naršyklėje nuotrauka yra blob: / data: nuoroda — fetch veikia. */
export async function readFileBytes(uri: string): Promise<ArrayBuffer> {
  return fetch(uri).then((res) => res.arrayBuffer());
}
