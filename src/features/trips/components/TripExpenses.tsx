import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Image, Modal, Pressable, View } from "react-native";

import { openFile } from "@/lib/openFile";
import { isPdf } from "@/utils/files";
import { Text } from "@/components/ui/Text";
import { SafeAreaView } from "react-native-safe-area-context";

import { Alert, Button, Card, TextField } from "@/components/ui";
import { EXPENSE_CATEGORY_LABELS } from "@/constants/trips";
import { useSession } from "@/features/auth";
import { getErrorMessage } from "@/lib/errors";
import type { TripExpense, TripRequest } from "@/types/domain";

import { expensesApi } from "../api/expensesApi";
import { formatMoney } from "../format";
import { ExpenseForm } from "./ExpenseForm";
import { usePerDiemRates } from "../hooks/usePerDiemRates";
import { calculatePerDiem } from "../perDiem";
import { balanceLabel, calculateSettlement } from "../settlement";
import { AdvanceCard } from "./AdvanceCard";
import { ReportPdfButton } from "./ReportPdfButton";
import { ReportStatusCard } from "./ReportStatusCard";

/** Kvito peržiūra per visą ekraną. */
function ReceiptViewer({
  url,
  onClose,
}: {
  url: string | null;
  onClose: () => void;
}) {
  return (
    <Modal
      visible={url !== null}
      animationType="fade"
      onRequestClose={onClose}
      transparent
    >
      <SafeAreaView className="flex-1 bg-black">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Uždaryti"
          onPress={onClose}
          hitSlop={12}
          className="flex-row items-center gap-1 self-end p-4"
        >
          <Ionicons name="close" size={24} color="#FFFFFF" />
          <Text className="text-base font-medium text-white">Uždaryti</Text>
        </Pressable>
        {url && (
          <Image
            source={{ uri: url }}
            accessibilityLabel="Kvito nuotrauka"
            style={{ flex: 1, width: "100%" }}
            resizeMode="contain"
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}

/** Buhalterio žyma įrašui: komentaras, ką taisyti (F-07). */
function FlagEditor({
  expense,
  onFlag,
}: {
  expense: TripExpense;
  onFlag: (comment: string | null) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(expense.reviewComment ?? "");
  const [busy, setBusy] = useState(false);

  const save = async (comment: string | null) => {
    setBusy(true);
    await onFlag(comment);
    setBusy(false);
    setOpen(false);
  };

  if (!open)
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        className="flex-row items-center gap-1 self-start py-1"
      >
        <Ionicons
          name={expense.reviewComment ? "create-outline" : "flag-outline"}
          size={15}
          color="#7A4E00"
        />
        <Text className="text-[13px] font-medium text-signal-700">
          {expense.reviewComment ? "Keisti pastabą" : "Pažymėti taisyti"}
        </Text>
      </Pressable>
    );

  return (
    <View className="gap-2">
      <TextField
        label="Ką pataisyti šiame įraše"
        placeholder="pvz. Kvitas neįskaitomas"
        value={text}
        onChangeText={setText}
        maxLength={500}
        autoFocus
      />
      <View className="flex-row gap-2">
        {expense.reviewComment && (
          <Button
            title="Nuimti"
            variant="ghost"
            className="h-11 flex-1"
            loading={busy}
            onPress={() => save(null)}
          />
        )}
        <Button
          title="Atšaukti"
          variant="ghost"
          className="h-11 flex-1"
          onPress={() => setOpen(false)}
        />
        <Button
          title="Pažymėti"
          className="h-11 flex-1"
          loading={busy}
          disabled={text.trim().length < 3}
          onPress={() => save(text)}
        />
      </View>
    </View>
  );
}

function ExpenseRow({
  expense,
  canDelete,
  canFlag,
  onOpenReceipt,
  onDelete,
  onFlag,
}: {
  expense: TripExpense;
  canDelete: boolean;
  canFlag: boolean;
  onOpenReceipt: (url: string) => void;
  onDelete: () => void;
  onFlag: (comment: string | null) => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);

  return (
    <View className="gap-2 border-b border-surface-border pb-3">
      <View className="flex-row items-start gap-3">
        {expense.receiptUrl &&
        expense.receiptPath &&
        isPdf(expense.receiptPath) ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Atidaryti PDF kvitą"
            onPress={() => openFile(expense.receiptUrl!).catch(() => undefined)}
            className="h-16 w-16 items-center justify-center rounded-xl bg-danger-50"
          >
            <Ionicons name="document-text-outline" size={24} color="#C8371E" />
            <Text className="font-mono text-[10px] font-bold text-danger-600">
              PDF
            </Text>
          </Pressable>
        ) : expense.receiptUrl ? (
          <Pressable
            accessibilityRole="imagebutton"
            accessibilityLabel="Atidaryti kvitą"
            onPress={() => onOpenReceipt(expense.receiptUrl!)}
          >
            <Image
              source={{ uri: expense.receiptUrl }}
              // Nuotraukoms iš interneto būtinas aiškus dydis
              style={{
                width: 64,
                height: 64,
                borderRadius: 10,
                backgroundColor: "#ECEFF3",
              }}
            />
          </Pressable>
        ) : (
          <View className="h-16 w-16 items-center justify-center rounded-xl bg-surface-muted">
            <Ionicons
              name={
                expense.receiptPath ? "alert-circle-outline" : "receipt-outline"
              }
              size={22}
              color="#8C96A5"
            />
            {/* Kvitas įkeltas, bet nuorodos gauti nepavyko (pvz. failas ištrintas) */}
            <Text className="text-center text-[10px] text-ink-subtle">
              {expense.receiptPath ? "nepasiekiamas" : "be kvito"}
            </Text>
          </View>
        )}
        <View className="flex-1 gap-0.5">
          <Text className="font-mono text-base font-bold text-ink">
            {formatMoney(expense.amount)}
          </Text>
          {expense.currency !== "EUR" && expense.amountOriginal !== null && (
            <Text className="font-mono text-xs text-ink-muted">
              {expense.amountOriginal.toFixed(2).replace(".", ",")}{" "}
              {expense.currency} · 1 € ={" "}
              {String(expense.exchangeRate).replace(".", ",")}{" "}
              {expense.currency}
            </Text>
          )}
          <Text className="text-sm text-ink">
            {EXPENSE_CATEGORY_LABELS[expense.category]}
          </Text>
          <Text className="font-mono text-xs text-ink-muted">
            {expense.spentOn}
          </Text>
          {expense.description !== "" && (
            <Text className="text-sm text-ink-muted">
              {expense.description}
            </Text>
          )}
        </View>
        {canDelete && !confirming && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ištrinti išlaidą"
            onPress={() => setConfirming(true)}
            hitSlop={12}
          >
            <Ionicons name="trash-outline" size={20} color="#8C96A5" />
          </Pressable>
        )}
      </View>
      {expense.reviewComment && (
        <Alert
          tone="warning"
          message={`Buhalteris: ${expense.reviewComment}`}
        />
      )}
      {canFlag && <FlagEditor expense={expense} onFlag={onFlag} />}
      {confirming && (
        <View className="flex-row gap-2">
          <Button
            title="Ištrinti"
            variant="danger"
            onPress={onDelete}
            className="h-11 flex-1"
          />
          <Button
            title="Ne"
            variant="ghost"
            onPress={() => setConfirming(false)}
            className="h-11 flex-1"
          />
        </View>
      )}
    </View>
  );
}

/** Suvestinės eilutė: pavadinimas kairėje, suma dešinėje (mono). */
function LedgerRow({
  label,
  value,
  strong = false,
  tone = "default",
}: {
  label: string;
  value: number;
  strong?: boolean;
  tone?: "default" | "danger";
}) {
  const color = tone === "danger" ? "text-danger-600" : "text-ink";
  return (
    <View className="flex-row items-baseline justify-between gap-3">
      <Text
        className={
          strong
            ? `flex-1 text-[15px] font-semibold ${color}`
            : "flex-1 text-sm text-ink-muted"
        }
      >
        {label}
      </Text>
      <Text
        className={
          strong
            ? `font-mono text-base font-bold ${color}`
            : "font-mono text-sm text-ink"
        }
      >
        {value < 0 ? `− ${formatMoney(-value)}` : formatMoney(value)}
      </Text>
    </View>
  );
}

/**
 * Faktinės komandiruotės išlaidos su kvitais. Darbuotojas prideda prie
 * savo patvirtintos komandiruotės; vadovas, admin ir finansai mato.
 * Pateikus ataskaitą buhalterijai, išlaidos užrakinamos.
 */
export function TripExpenses({
  trip,
  onChanged,
}: {
  trip: TripRequest;
  /** Pasikeitė ataskaitos būsena — reikia perkrauti komandiruotę */
  onChanged: () => void;
}) {
  const { user } = useSession();
  const isOwner = trip.employee.id === user.id;
  const canEdit =
    isOwner &&
    (trip.reportStatus === "open" || trip.reportStatus === "returned");
  const [expenses, setExpenses] = useState<TripExpense[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setExpenses(await expensesApi.listForTrip(trip.id));
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }, [trip.id]);

  // Kvitų nuorodos galioja ribotai — atnaujinama grįžus į ekraną
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const remove = async (expense: TripExpense) => {
    try {
      await expensesApi.remove(expense);
      await load();
    } catch (e) {
      setError(getErrorMessage(e));
    }
  };

  const flag = async (expense: TripExpense, comment: string | null) => {
    try {
      await expensesApi.flag(expense.id, comment);
      await load();
    } catch (e) {
      setError(getErrorMessage(e));
    }
  };

  const total = (expenses ?? []).reduce((sum, e) => sum + e.amount, 0);
  const rates = usePerDiemRates();
  const perDiem = calculatePerDiem(trip, rates);
  const settlement = calculateSettlement(
    total,
    perDiem?.amount ?? 0,
    trip.advanceAmount,
  );
  const isReviewer =
    !isOwner && (user.role === "finance" || user.role === "admin");
  const withoutReceipt = (expenses ?? []).filter((e) => !e.receiptPath).length;

  return (
    <View className="gap-2">
      <Text className="font-display text-[13px] uppercase tracking-label text-ink-muted">
        Faktinės išlaidos
      </Text>
      <Card className="gap-4">
        {error && <Alert message={error} />}

        <View className="flex-row justify-between">
          <View className="gap-0.5">
            <Text className="font-display text-[12px] uppercase tracking-label text-ink-subtle">
              Išleista
            </Text>
            <Text className="font-mono text-[26px] font-bold text-ink">
              {formatMoney(total)}
            </Text>
          </View>
          {trip.estimatedCost !== null && (
            <View className="items-end gap-0.5">
              <Text className="font-display text-[12px] uppercase tracking-label text-ink-subtle">
                Planuota
              </Text>
              <Text className="text-base text-ink-muted">
                {formatMoney(trip.estimatedCost)}
              </Text>
            </View>
          )}
        </View>
        {/* Atsiskaitymo suvestinė — kaip apskaitos žurnale */}
        <View className="gap-2 rounded-xl bg-surface-muted p-3.5">
          <LedgerRow label="Išlaidos pagal dokumentus" value={total} />
          {perDiem && (
            <LedgerRow
              label={`Dienpinigiai: ${perDiem.days} d. × ${formatMoney(perDiem.rate)}${perDiem.usedFallback ? " (kita valstybė)" : ""}`}
              value={perDiem.amount}
            />
          )}
          <View className="border-t border-surface-border" />
          <LedgerRow
            label="Iš viso atlyginti"
            value={settlement.total}
            strong
          />
          {settlement.advance > 0 && (
            <LedgerRow label="Gautas avansas" value={-settlement.advance} />
          )}
          {settlement.advance > 0 && (
            <View className="border-t border-dashed border-ink-subtle" />
          )}
          {settlement.advance > 0 && (
            <LedgerRow
              label={balanceLabel(settlement.balance)}
              value={Math.abs(settlement.balance)}
              strong
              tone={settlement.balance < 0 ? "danger" : "default"}
            />
          )}
          {perDiem && !perDiem.locked && (
            <Text className="text-xs text-ink-subtle">
              Dienpinigiai pagal maksimalias normas (Vyriausybės nutarimas Nr.
              526). Užfiksuojami pateikus ataskaitą.
            </Text>
          )}
        </View>
        {withoutReceipt > 0 && (
          <Alert
            tone="info"
            message={`Išlaidų be kvito nuotraukos: ${withoutReceipt}.`}
          />
        )}

        {expenses?.length === 0 && (
          <Text className="text-sm text-ink-muted">
            {isOwner
              ? "Fotografuokite kvitus vos sumokėję — buhalteriui viskas bus aišku."
              : "Darbuotojas dar nepridėjo išlaidų."}
          </Text>
        )}
        {expenses?.map((expense) => (
          <ExpenseRow
            key={expense.id}
            expense={expense}
            canDelete={canEdit}
            canFlag={isReviewer && trip.reportStatus === "submitted"}
            onOpenReceipt={setReceiptUrl}
            onDelete={() => remove(expense)}
            onFlag={(comment) => flag(expense, comment)}
          />
        ))}

        {canEdit && !adding && (
          <Button title="Pridėti išlaidą" onPress={() => setAdding(true)} />
        )}
      </Card>

      {canEdit && adding && (
        <ExpenseForm
          trip={trip}
          onCancel={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            load();
          }}
        />
      )}

      {isReviewer && trip.reportStatus !== "paid" && (
        <AdvanceCard trip={trip} onSaved={onChanged} />
      )}

      {expenses && (
        <ReportStatusCard
          trip={trip}
          expenseCount={expenses.length}
          flaggedCount={expenses.filter((e) => e.reviewComment).length}
          onChanged={onChanged}
        />
      )}
      {expenses && expenses.length > 0 && (
        <ReportPdfButton trip={trip} expenses={expenses} perDiem={perDiem} />
      )}

      <ReceiptViewer url={receiptUrl} onClose={() => setReceiptUrl(null)} />
    </View>
  );
}
