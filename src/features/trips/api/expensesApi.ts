import { AppError, toAppError } from "@/lib/errors";
import { readFileBytes } from "@/lib/readFileBytes";
import { supabase } from "@/lib/supabase";
import type { ExpenseCategory, TripExpense } from "@/types/domain";

const BUCKET = "receipts";
/** Kiek laiko galioja nuoroda į kvito nuotrauką */
const RECEIPT_URL_TTL_SECONDS = 60 * 60;

export interface NewExpenseInput {
  tripId: string;
  organizationId: string;
  category: ExpenseCategory;
  /** Kai category = „other“ */
  categoryOther: string;
  /** Eurais */
  amount: number;
  /** Užsienio valiuta (F-07); null — eurais */
  foreign: { currency: string; amount: number; rate: number } | null;
  /** YYYY-MM-DD */
  spentOn: string;
  description: string;
  /** Nuotrauka (expo-image-picker) arba PDF (expo-document-picker) */
  receipt: { uri: string; mimeType?: string | null } | null;
}

interface ExpenseRow {
  id: string;
  trip_id: string;
  employee_id: string;
  category: ExpenseCategory;
  category_other: string;
  amount: number | string;
  spent_on: string;
  description: string;
  receipt_path: string | null;
  currency: string;
  amount_original: number | string | null;
  exchange_rate: number | string | null;
  review_comment: string | null;
}

const extensionFor = (mimeType: string) =>
  ({
    "image/png": "png",
    "image/webp": "webp",
    "image/heic": "heic",
    "application/pdf": "pdf",
  })[mimeType] ?? "jpg";

/** Įkelia kvitą į <organization_id>/<trip_id>/<atsitiktinis>.<ext> */
async function uploadReceipt(
  organizationId: string,
  tripId: string,
  receipt: NonNullable<NewExpenseInput["receipt"]>,
): Promise<string> {
  const contentType = receipt.mimeType ?? "image/jpeg";
  const random = Math.random().toString(36).slice(2, 10);
  const path = `${organizationId}/${tripId}/${Date.now()}-${random}.${extensionFor(contentType)}`;

  // Supabase rekomenduojamas būdas React Native: failas kaip ArrayBuffer
  const body = await readFileBytes(receipt.uri).catch(() => null);
  // Tuščio failo neįkeliame — kitaip kvitas „įsikeltų“, bet nesimatytų
  if (!body || body.byteLength === 0) throw new AppError("UPLOAD_FAILED");
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, body, { contentType });
  if (error) throw new AppError("UPLOAD_FAILED");
  return path;
}

export const expensesApi = {
  /** Komandiruotės išlaidos su laikinomis nuorodomis į kvitus. */
  async listForTrip(tripId: string): Promise<TripExpense[]> {
    const { data, error } = await supabase
      .from("trip_expenses")
      .select(
        "id, trip_id, employee_id, category, category_other, amount, spent_on, description, receipt_path, currency, amount_original, exchange_rate, review_comment",
      )
      .eq("trip_id", tripId)
      .order("spent_on")
      .order("created_at");
    if (error) throw toAppError(error);
    const rows = data as ExpenseRow[];

    const paths = rows.flatMap((r) => (r.receipt_path ? [r.receipt_path] : []));
    const urls = new Map<string, string>();
    if (paths.length) {
      const { data: signed } = await supabase.storage
        .from(BUCKET)
        .createSignedUrls(paths, RECEIPT_URL_TTL_SECONDS);
      for (const s of signed ?? []) {
        if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
      }
    }

    return rows.map((r) => ({
      id: r.id,
      tripId: r.trip_id,
      employeeId: r.employee_id,
      category: r.category,
      categoryOther: r.category_other,
      amount: Number(r.amount),
      currency: r.currency,
      amountOriginal:
        r.amount_original === null ? null : Number(r.amount_original),
      exchangeRate: r.exchange_rate === null ? null : Number(r.exchange_rate),
      reviewComment: r.review_comment,
      spentOn: r.spent_on,
      description: r.description,
      receiptPath: r.receipt_path,
      receiptUrl: r.receipt_path ? (urls.get(r.receipt_path) ?? null) : null,
    }));
  },

  /** Prisijungusio darbuotojo visų komandiruočių išlaidų suma. */
  async totalForEmployee(employeeId: string): Promise<number> {
    const { data, error } = await supabase
      .from("trip_expenses")
      .select("amount")
      .eq("employee_id", employeeId);
    if (error) throw toAppError(error);
    return (data as { amount: number | string }[]).reduce(
      (sum, r) => sum + Number(r.amount),
      0,
    );
  },

  async create(input: NewExpenseInput): Promise<void> {
    const receiptPath = input.receipt
      ? await uploadReceipt(input.organizationId, input.tripId, input.receipt)
      : null;

    const { error } = await supabase.from("trip_expenses").insert({
      trip_id: input.tripId,
      category: input.category,
      category_other: input.category === "other" ? input.categoryOther : "",
      amount: input.amount,
      currency: input.foreign?.currency ?? "EUR",
      amount_original: input.foreign?.amount ?? null,
      exchange_rate: input.foreign?.rate ?? null,
      spent_on: input.spentOn,
      description: input.description,
      receipt_path: receiptPath,
    });
    if (error) {
      // Išlaida neišsaugota — kvito nuotrauka nebereikalinga
      if (receiptPath)
        await supabase.storage.from(BUCKET).remove([receiptPath]);
      throw toAppError(error);
    }
  },

  /** Buhalteris pažymi įrašą taisyti (comment null — nuima žymą). */
  async flag(id: string, comment: string | null): Promise<void> {
    const { error } = await supabase.rpc("flag_trip_expense", {
      p_id: id,
      p_comment: comment,
    });
    if (error) throw toAppError(error);
  },

  async remove(expense: TripExpense): Promise<void> {
    const { error } = await supabase
      .from("trip_expenses")
      .delete()
      .eq("id", expense.id);
    if (error) throw toAppError(error);
    if (expense.receiptPath)
      await supabase.storage.from(BUCKET).remove([expense.receiptPath]);
  },
};
