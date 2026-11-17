import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Image, Modal, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Alert, Button, Card } from "@/components/ui";
import { EXPENSE_CATEGORY_LABELS } from "@/constants/trips";
import { useSession } from "@/features/auth";
import { getErrorMessage } from "@/lib/errors";
import type { TripExpense, TripRequest } from "@/types/domain";

import { expensesApi } from "../api/expensesApi";
import { formatMoney } from "../format";
import { ExpenseForm } from "./ExpenseForm";
import { usePerDiemRates } from "../hooks/usePerDiemRates";
import { calculatePerDiem } from "../perDiem";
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
            className="flex-1"
            resizeMode="contain"
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}

function ExpenseRow({
  expense,
  canDelete,
  onOpenReceipt,
  onDelete,
}: {
  expense: TripExpense;
  canDelete: boolean;
  onOpenReceipt: (url: string) => void;
  onDelete: () => void;
}) {
  const [confirming, setConfirming] = useState(false);

  return (
    <View className="gap-2 border-b border-surface-border pb-3">
      <View className="flex-row items-start gap-3">
        {expense.receiptUrl ? (
          <Pressable
            accessibilityRole="imagebutton"
            accessibilityLabel="Atidaryti kvitą"
            onPress={() => onOpenReceipt(expense.receiptUrl!)}
          >
            <Image
              source={{ uri: expense.receiptUrl }}
              className="h-16 w-16 rounded-xl bg-surface-muted"
            />
          </Pressable>
        ) : (
          <View className="h-16 w-16 items-center justify-center rounded-xl bg-surface-muted">
            <Ionicons
              name={
                expense.receiptPath ? "alert-circle-outline" : "receipt-outline"
              }
              size={22}
              color="#94A3B8"
            />
            {/* Kvitas įkeltas, bet nuorodos gauti nepavyko (pvz. failas ištrintas) */}
            <Text className="text-center text-[10px] text-ink-subtle">
              {expense.receiptPath ? "nepasiekiamas" : "be kvito"}
            </Text>
          </View>
        )}
        <View className="flex-1 gap-0.5">
          <Text className="text-base font-semibold text-ink">
            {formatMoney(expense.amount)}
          </Text>
          <Text className="text-sm text-ink">
            {EXPENSE_CATEGORY_LABELS[expense.category]}
          </Text>
          <Text className="text-xs text-ink-muted">{expense.spentOn}</Text>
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
            <Ionicons name="trash-outline" size={20} color="#94A3B8" />
          </Pressable>
        )}
      </View>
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

  const total = (expenses ?? []).reduce((sum, e) => sum + e.amount, 0);
  const rates = usePerDiemRates();
  const perDiem = calculatePerDiem(trip, rates);
  const withoutReceipt = (expenses ?? []).filter((e) => !e.receiptPath).length;

  return (
    <View className="gap-2">
      <Text className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
        Faktinės išlaidos
      </Text>
      <Card className="gap-4">
        {error && <Alert message={error} />}

        <View className="flex-row justify-between">
          <View className="gap-0.5">
            <Text className="text-xs text-ink-muted">Išleista</Text>
            <Text className="text-2xl font-bold text-ink">
              {formatMoney(total)}
            </Text>
          </View>
          {trip.estimatedCost !== null && (
            <View className="items-end gap-0.5">
              <Text className="text-xs text-ink-muted">Planuota</Text>
              <Text className="text-base text-ink-muted">
                {formatMoney(trip.estimatedCost)}
              </Text>
            </View>
          )}
        </View>
        {perDiem && (
          <View className="gap-2 rounded-2xl bg-surface-muted p-3">
            <View className="flex-row justify-between gap-3">
              <Text className="flex-1 text-sm text-ink-muted">
                Dienpinigiai: {perDiem.days} d. × {formatMoney(perDiem.rate)}
                {perDiem.usedFallback ? " (kita valstybė)" : ""}
              </Text>
              <Text className="text-sm font-medium text-ink">
                {formatMoney(perDiem.amount)}
              </Text>
            </View>
            <View className="flex-row justify-between gap-3">
              <Text className="flex-1 text-sm font-semibold text-ink">
                Iš viso atlyginti
              </Text>
              <Text className="text-base font-bold text-ink">
                {formatMoney(total + perDiem.amount)}
              </Text>
            </View>
            {!perDiem.locked && (
              <Text className="text-xs text-ink-subtle">
                Pagal maksimalias normas (Vyriausybės nutarimas Nr. 526).
                Užfiksuojama pateikus ataskaitą.
              </Text>
            )}
          </View>
        )}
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
            onOpenReceipt={setReceiptUrl}
            onDelete={() => remove(expense)}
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

      {expenses && (
        <ReportStatusCard
          trip={trip}
          expenseCount={expenses.length}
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
