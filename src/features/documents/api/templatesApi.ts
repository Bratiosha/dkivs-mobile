import { toAppError } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

import { DEFAULT_TEMPLATES } from "../defaults";
import type { DocumentKind, DocumentTemplate } from "../types";

export const templatesApi = {
  /** Įmonės šablonas arba numatytasis. */
  async get(
    organizationId: string,
    kind: DocumentKind,
  ): Promise<DocumentTemplate> {
    const { data, error } = await supabase
      .from("document_templates")
      .select("kind, title, body")
      .eq("organization_id", organizationId)
      .eq("kind", kind)
      .maybeSingle();
    if (error) throw toAppError(error);
    return data
      ? { kind, title: data.title, body: data.body, custom: true }
      : DEFAULT_TEMPLATES[kind];
  },

  async save(kind: DocumentKind, title: string, body: string): Promise<void> {
    const { error } = await supabase.rpc("save_document_template", {
      p_kind: kind,
      p_title: title,
      p_body: body,
    });
    if (error) throw toAppError(error);
  },

  async reset(kind: DocumentKind): Promise<void> {
    const { error } = await supabase.rpc("reset_document_template", {
      p_kind: kind,
    });
    if (error) throw toAppError(error);
  },
};
