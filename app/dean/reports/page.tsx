"use client";
import { BarChart3 } from "lucide-react";
import { useEffect, useState } from "react";
import { PeriodSummaryReportView } from "@/components/reports/PeriodSummaryReport";
import { RatingListReportView } from "@/components/reports/RatingListReport";
import { StudentCardReportView } from "@/components/reports/StudentCardReport";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs } from "@/components/ui/Tabs";
import { ApiError, api } from "@/lib/api";
import { sortPeriods } from "@/lib/reports";
import type { Paginated, Period } from "@/lib/types";

const TABS = [
  { id: "rating-list", label: "Рейтинговый список" },
  { id: "student-card", label: "Карточка студента" },
  { id: "period-summary", label: "Сводка по периоду" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default function DeanReportsPage() {
  const [tab, setTab] = useState<TabId>("rating-list");
  const [periods, setPeriods] = useState<Period[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setError(null);
    api<Paginated<Period>>("/periods", { query: { per_page: 100 } })
      .then((r) => setPeriods(sortPeriods(r.data)))
      .catch((e) => {
        setPeriods([]);
        setError(
          e instanceof ApiError ? e.message : "Не удалось загрузить периоды.",
        );
      });
  }, [reload]);

  return (
    <>
      <div className="no-print">
        <PageHeader
          title="Отчёты"
          description="Рейтинговые списки и аналитические отчёты с экспортом и печатью"
        />
        <div className="mb-5">
          <Tabs tabs={[...TABS]} value={tab} onChange={setTab} />
        </div>
      </div>

      {periods === null && <Skeleton className="h-32 w-full rounded-card" />}

      {periods && periods.length === 0 && (
        <Card>
          <EmptyState
            icon={BarChart3}
            title={error ? "Не удалось загрузить периоды" : "Периодов пока нет"}
            text={
              error ??
              "Создайте период в разделе «Периоды рейтинга», чтобы формировать отчёты."
            }
            action={
              error ? (
                <Button
                  variant="outline"
                  onClick={() => setReload((n) => n + 1)}
                >
                  Повторить
                </Button>
              ) : undefined
            }
          />
        </Card>
      )}

      {periods && periods.length > 0 && (
        <>
          {tab === "rating-list" && (
            <RatingListReportView key="rl" periods={periods} />
          )}
          {tab === "student-card" && (
            <StudentCardReportView key="sc" periods={periods} />
          )}
          {tab === "period-summary" && (
            <PeriodSummaryReportView key="ps" periods={periods} />
          )}
        </>
      )}
    </>
  );
}
