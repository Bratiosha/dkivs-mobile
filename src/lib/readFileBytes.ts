import { File } from "expo-file-system";

/**
 * Vietinio failo (file://… iš kameros ar galerijos) turinys įkėlimui.
 * React Native fetch(uri).arrayBuffer() kai kuriuose įrenginiuose grąžina
 * tuščią failą, todėl telefone skaitoma per expo-file-system.
 * Web versija: readFileBytes.web.ts.
 */
export async function readFileBytes(uri: string): Promise<ArrayBuffer> {
  return new File(uri).arrayBuffer();
}
