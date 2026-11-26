import { Ionicons } from "@expo/vector-icons";
import { Redirect, useRouter } from "expo-router";
import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/layout/EmptyState";
import { ScreenTitle } from "@/components/layout/ScreenTitle";
import { Alert, Button, Card } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { TRIP_REVIEWER_ROLES } from "@/constants/roles";
import { useSession } from "@/features/auth";
import { StatTile } from "@/features/dashboard";
import {
  BarList,
  buildReportXlsx,
  byCategory,
  byCountry,
  byDepartment,
  byMonth,
  planVsActual,
  summarize,
  useReport,
  type ReportPeriod,
} from "@/features/reports";
import { formatMoney } from "@/features/trips";
import { getErrorMessage } from "@/lib/errors";
import { shareFile } from "@/lib/shareFile";
import { XLSX_MIME } from "@/lib/xlsx";
import { cn } from "@/utils/cn";
import { todayIso } from "@/utils/date";

const PERIODS: { value: ReportPeriod; label: string }[] = [
  { value: "month", label: "Šis mėnuo" },
  { value: "quarter", label: "Ketvirtis" },
  { value: "year", label: "Šie metai" },
  { value: "all", label: "Visos" },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <Text className="font-display text-[13px] uppercase tracking-label text-ink-muted">
        {title}
      </Text>
      <Card>{children}</Card>
    </View>
  );
}

/** Išlaidų ataskaitos buhalterijai ir vadovybei. */
export default function ReportsScreen() {
  const router = useRouter();
  const { user, organization, department } = useSession();
  const [period, setPeriod] = useState<ReportPeriod>("year");
  const { trips, error, refreshing, refresh } = useReport(period);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  if (!TRIP_REVIEWER_ROLES.includes(user.role))
    return <Redirect href="/home" />;

  const back = () =>
    router.canGoBack() ? router.back() : router.replace("/approvals");

  const exportExcel = async () => {
    if (!trips) return;
    setExportError(null);
    setExporting(true);
    try {
      await shareFile(
        buildReportXlsx(
          trips,
          period,
          user.role === "manager" ? department.name : organization.name,
        ),
        `DKIVS-komandiruotes-${todayIso()}.xlsx`,
        XLSX_MIME,
      );
    } catch (e) {
      setExportError(getErrorMessage(e));
    } finally {
      setExporting(false);
    }
  };

  const summary = trips ? summarize(trips) : null;
  const plan = trips ? planVsActual(trips) : [];
  const variance =
    summary && summary.planned > 0
      ? Math.round(
          ((summary.actualWithPlan - summary.planned) / summary.planned) * 100,
        )
      : null;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface-muted">
      <ScrollView
        contentContainerClassName="flex-grow gap-5 px-6 py-6"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        <Pressable
          accessibilityRole="button"
          onPress={back}
          hitSlop={12}
          className="flex-row items-center gap-1 self-start"
        >
          <Ionicons name="chevron-back" size={20} color="#0D2B4E" />
          <Text className="text-base font-medium text-brand-600">Atgal</Text>
        </Pressable>

        <ScreenTitle
          title="Ataskaitos"
          subtitle={
            user.role === "manager" ? department.name : organization.name
          }
        />

        <View className="-mt-3 flex-row flex-wrap gap-2">
          {PERIODS.map((p) => (
            <Pressable
              key={p.value}
              accessibilityRole="tab"
              accessibilityState={{ selected: period === p.value }}
              onPress={() => setPeriod(p.value)}
              className={cn(
                "rounded-lg border px-3.5 py-2",
                period === p.value
                  ? "border-brand-600 bg-brand-600"
                  : "border-surface-border bg-surface",
              )}
            >
              <Text
                className={cn(
                  "font-display text-[15px] uppercase tracking-label",
                  period === p.value ? "text-white" : "text-ink-muted",
                )}
              >
                {p.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {error && <Alert message={error} />}

        {!trips && !error && (
          <View className="items-center py-16">
            <ActivityIndicator color="#0D2B4E" />
          </View>
        )}

        {trips && trips.length === 0 && (
          <Card className="h-64">
            <EmptyState
              icon="bar-chart-outline"
              title="Duomenų nėra"
              description="Per šį laikotarpį patvirtintų komandiruočių nėra. Pasirinkite ilgesnį laikotarpį."
            />
          </Card>
        )}

        {summary && trips && trips.length > 0 && (
          <>
            <View className="flex-row gap-3">
              <StatTile label="Komandiruotės" value={String(summary.trips)} />
              <StatTile label="Iš viso" value={formatMoney(summary.total)} />
              <StatTile label="Mokėti" value={formatMoney(summary.toPay)} />
            </View>

            {plan.length > 0 && (
              <Section title="Planas ir faktas">
                <View className="gap-4">
                  <View className="flex-row gap-4">
                    <View className="flex-1 gap-0.5">
                      <Text className="font-display text-[12px] uppercase tracking-label text-ink-subtle">
                        Planuota
                      </Text>
                      <Text className="font-mono text-lg font-bold text-ink">
                        {formatMoney(summary.planned)}
                      </Text>
                    </View>
                    <View className="flex-1 gap-0.5">
                      <Text className="font-display text-[12px] uppercase tracking-label text-ink-subtle">
                        Išleista
                      </Text>
                      <Text className="font-mono text-lg font-bold text-ink">
                        {formatMoney(summary.actualWithPlan)}
                      </Text>
                    </View>
                    {variance !== null && (
                      <View className="items-end gap-0.5">
                        <Text className="font-display text-[12px] uppercase tracking-label text-ink-subtle">
                          Skirtumas
                        </Text>
                        <Text className="font-mono text-lg font-bold text-ink">
                          {variance > 0 ? "+" : ""}
                          {variance} %
                        </Text>
                      </View>
                    )}
                  </View>
                  <BarList data={plan} showVariance />
                  <View className="flex-row items-center gap-4">
                    <View className="flex-row items-center gap-1.5">
                      <View className="h-2.5 w-5 rounded-full bg-brand-600" />
                      <Text className="text-xs text-ink-muted">
                        Faktinės išlaidos
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-1.5">
                      <View className="h-3.5 w-[3px] rounded-sm bg-signal" />
                      <Text className="text-xs text-ink-muted">Planas</Text>
                    </View>
                  </View>
                  <Text className="text-xs leading-4 text-ink-subtle">
                    Lyginamos tik komandiruotės su nurodytu planu, be
                    dienpinigių.
                  </Text>
                </View>
              </Section>
            )}

            <Section title="Pagal padalinį">
              <BarList data={byDepartment(trips)} />
            </Section>
            <Section title="Pagal šalį">
              <BarList data={byCountry(trips)} />
            </Section>
            <Section title="Pagal mėnesį">
              <BarList data={byMonth(trips)} />
            </Section>
            <Section title="Pagal išlaidų rūšį">
              <BarList data={byCategory(trips)} />
            </Section>

            <View className="gap-2">
              {exportError && <Alert message={exportError} />}
              <Button
                title="Eksportuoti į Excel"
                variant="secondary"
                loading={exporting}
                onPress={exportExcel}
              />
              <Text className="text-center text-xs text-ink-subtle">
                .xlsx failas su lapais: suvestinė, komandiruotės, planas ir
                faktas, pagal padalinį, šalį, mėnesį ir išlaidų rūšį
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
