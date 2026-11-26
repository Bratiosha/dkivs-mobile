import { Alert } from "@/components/ui";
import { useSession } from "@/features/auth";
import type { TripRequest } from "@/types/domain";
import { todayIso } from "@/utils/date";

import { reportDeadline } from "../deadline";
import { useReportDeadlineDays } from "../useReportDeadlineDays";

const daysWord = (n: number) =>
  n % 10 === 1 && n % 100 !== 11
    ? "diena"
    : n % 10 === 0 || (n % 100 >= 11 && n % 100 <= 19)
      ? "dienų"
      : "dienos";

/** Ataskaitos termino priminimas komandiruotės ekrane (F-21). */
export function ReportDeadlineBanner({
  trip,
  own,
}: {
  trip: TripRequest;
  /** Darbuotojui — „pateikite“, kitiems — informacija */
  own: boolean;
}) {
  const { organization } = useSession();
  const days = useReportDeadlineDays(organization.id);
  const deadline = reportDeadline(trip, days);
  if (!deadline) return null;

  // Komandiruotė dar nesibaigė — terminas tik informacinis
  if (trip.endDate >= todayIso() && own)
    return (
      <Alert
        tone="info"
        message={`Grįžus išlaidų ataskaitą pateikite per ${days} d. — iki ${deadline.date}.`}
      />
    );

  if (deadline.level === "overdue")
    return (
      <Alert
        tone="danger"
        message={`Ataskaitos terminas praleistas: reikėjo pateikti iki ${deadline.date} (vėluoja ${-deadline.daysLeft} ${daysWord(-deadline.daysLeft)}).`}
      />
    );

  const left =
    deadline.daysLeft === 0
      ? "šiandien paskutinė diena"
      : `liko ${deadline.daysLeft} ${daysWord(deadline.daysLeft)}`;
  return (
    <Alert
      tone={deadline.level === "soon" ? "warning" : "info"}
      message={
        own
          ? `Pateikite išlaidų ataskaitą iki ${deadline.date} (${left}).`
          : `Ataskaitos terminas ${deadline.date} (${left}).`
      }
    />
  );
}
