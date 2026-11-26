import { AppError, toAppError } from "@/lib/errors";
import { readFileBytes } from "@/lib/readFileBytes";
import { supabase } from "@/lib/supabase";
import { safeFileName } from "@/utils/files";

import type { PickedFile, TripAttachment } from "../types";

const BUCKET = "attachments";
const URL_TTL_SECONDS = 60 * 60;
export const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024;

interface Row {
  id: string;
  trip_id: string;
  uploaded_by: string;
  file_name: string;
  file_path: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
  uploader: { first_name: string; last_name: string } | null;
}

export const attachmentsApi = {
  async listForTrip(tripId: string): Promise<TripAttachment[]> {
    const { data, error } = await supabase
      .from("trip_attachments")
      .select(
        "id, trip_id, uploaded_by, file_name, file_path, mime_type, size_bytes, created_at, uploader:employees!trip_attachments_uploaded_by_fkey (first_name, last_name)",
      )
      .eq("trip_id", tripId)
      .order("created_at");
    if (error) throw toAppError(error);
    const rows = data as unknown as Row[];

    const urls = new Map<string, string>();
    if (rows.length) {
      const { data: signed } = await supabase.storage
        .from(BUCKET)
        .createSignedUrls(
          rows.map((r) => r.file_path),
          URL_TTL_SECONDS,
        );
      for (const s of signed ?? [])
        if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
    }

    return rows.map((r) => ({
      id: r.id,
      tripId: r.trip_id,
      uploadedById: r.uploaded_by,
      uploadedByName: r.uploader
        ? `${r.uploader.first_name} ${r.uploader.last_name}`
        : "",
      fileName: r.file_name,
      filePath: r.file_path,
      mimeType: r.mime_type,
      sizeBytes: Number(r.size_bytes),
      createdAt: r.created_at,
      url: urls.get(r.file_path) ?? null,
    }));
  },

  /** Įkelia failą į <organization_id>/<trip_id>/… ir įrašo priedą. */
  async upload(input: {
    tripId: string;
    organizationId: string;
    employeeId: string;
    file: PickedFile;
  }): Promise<void> {
    const { tripId, organizationId, employeeId, file } = input;
    if (file.size > MAX_ATTACHMENT_BYTES) throw new AppError("FILE_TOO_LARGE");

    const body = await readFileBytes(file.uri).catch(() => null);
    if (!body || body.byteLength === 0) throw new AppError("UPLOAD_FAILED");

    const random = Math.random().toString(36).slice(2, 8);
    const path = `${organizationId}/${tripId}/${Date.now()}-${random}-${safeFileName(file.name)}`;
    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(path, body, { contentType: file.mimeType });
    if (uploadError)
      throw new AppError(
        /mime|type/i.test(uploadError.message)
          ? "FILE_TYPE_NOT_ALLOWED"
          : "UPLOAD_FAILED",
      );

    const { error } = await supabase.from("trip_attachments").insert({
      trip_id: tripId,
      uploaded_by: employeeId,
      file_name: file.name.slice(0, 200),
      file_path: path,
      mime_type: file.mimeType,
      size_bytes: body.byteLength,
    });
    if (error) {
      await supabase.storage.from(BUCKET).remove([path]);
      throw toAppError(error);
    }
  },

  async remove(attachment: TripAttachment): Promise<void> {
    const { error } = await supabase
      .from("trip_attachments")
      .delete()
      .eq("id", attachment.id);
    if (error) throw toAppError(error);
    await supabase.storage.from(BUCKET).remove([attachment.filePath]);
  },
};
