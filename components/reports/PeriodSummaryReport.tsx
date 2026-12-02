"use client";
import { BarChart3, FileSearch } from "lucide-react";
import { useState } from "react";
import { HBars, Histogram } from "@/components/charts/Charts";
import { ErrorBanner, ReportHeader } from "@/components/reports/ReportHeader";
import { ExportMenu } from "@/components/reports/ExportMenu";
import { Button } from "@/components/ui/Button";
import { Card, StatCard } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField, Select } from "@/components/ui/Field";
import { ApiError, api } from "@/lib/api";
import { formatNumber, formatRating, RATING_MAX } from "@/lib/format";
import {
  defaultPeriodId,
  exportReport,
  type PeriodSummaryReport,
} from "@/lib/reports";
import type { Period } from "@/lib/types";

export function PeriodSummaryReportView({ periods }: { periods: Period[] }) {
  const [periodId, setPeriodId] = useState(defaultPeriodId(periods));
  const [appliedId, setAppliedId] = useState<string | null>(null);
  const [data, setData] = useState<PeriodSummaryReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    if (!periodId) {
      setError("Выберите период.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ data: PeriodSummaryReport }>(
        "/reports/period-summary",
        { query: { period_id: periodId } },
      );
      setData(res.data);
      setAppliedId(periodId);
    } catch (e) {
      setData(null);
      setError(
        e instanceof ApiError
          ? (e.fieldError("period_id") ?? e.message)
          : "Не удалось сформировать отчёт.",
      );
    } finally {
      setLoading(false);
    }
  };

  const distribution = data
    ? Object.entries(data.distribution).map(([label, value]) => ({
        label,
        value,
      }))
    : [];

  return (
    <>
      <Card className="no-print mb-6 p-5">
        <div className="grid items-end gap-4 md:grid-cols-[1fr_auto]">
          <FormField label="Период" htmlFor="ps-period">
            <Select
              id="ps-period"
              value={periodId}
              onChange={(e) => setPeriodId(e.target.value)}
            >
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </FormField>
          <Button icon={FileSearch} loading={loading} onClick={generate}>
            Сформировать
          </Button>
        </div>
      </Card>

      {error && <ErrorBanner>{error}</ErrorBanner>}

      {!data && !error && (
        <Card className="no-print">
          <EmptyState
            icon={BarChart3}
            title="Отчёт ещё не сформирован"
            text="Выберите период и нажмите «Сформировать»."
          />
        </Card>
      )}

      {data && appliedId && (
        <>
          <ReportHeader
            title="Сводка по периоду"
            period={data.period.name}
            generatedAt={data.generated_at}
            actions={
              <ExportMenu
                onPrint={() => window.print()}
                onExport={(f) =>
                  exportReport("period-summary", { period_id: appliedId }, f)
                }
              />
            }
          />

          {data.totals.students_count === 0 ? (
            <Card>
              <EmptyState
                icon={BarChart3}
                title="Данные отсутствуют"
                text="По выбранному периоду нет студентов с рейтингом."
              />
            </Card>
          ) : (
            <>
              <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Студентов"
                  value={formatNumber(data.totals.students_count)}
                />
                <StatCard
                  label="Средний рейтинг"
                  value={
                    <>
                      {formatRating(data.totals.avg_rating)}
                      <span className="ml-1 text-base font-medium text-ink-soft">
                        / {RATING_MAX}
                      </span>
                    </>
                  }
                />
                <StatCard
                  label="Максимальный"
                  value={formatRating(data.totals.max_rating)}
                />
                <StatCard
                  label="Минимальный"
                  value={formatRating(data.totals.min_rating)}
                />
              </div>

              <div className="grid gap-6 xl:grid-cols-2">
                <Card className="p-6 xl:col-span-2">
                  <h3 className="text-lg font-bold text-ink">
                    Распределение студентов по рейтингу
                  </h3>
                  <p className="mb-4 mt-0.5 text-sm text-ink-soft">
                    Число студентов в каждом диапазоне баллов
                  </p>
                  {distribution.length ? (
                    <Histogram data={distribution} />
                  ) : (
                    <p className="py-10 text-center text-sm text-ink-soft">
                      Нет данных для построения.
                    </p>
                  )}
                </Card>
                <Card className="p-6">
                  <h3 className="text-lg font-bold text-ink">
                    Средний рейтинг по группам
                  </h3>
                  <p className="mb-5 mt-0.5 text-sm text-ink-soft">
                    Шкала от 0 до {RATING_MAX}
                  </p>
                  <HBars
                    items={data.groups.map((g) => ({
                      id: g.group_id,
                      label: `Группа ${g.group_name}`,
                      value: g.avg_rating,
                      hint: `${g.students_count} студ.`,
                    }))}
                  />
                </Card>
                <Card className="p-6">
                  <h3 className="text-lg font-bold text-ink">
                    Средний рейтинг по дисциплинам
                  </h3>
                  <p className="mb-5 mt-0.5 text-sm text-ink-soft">
                    Шкала от 0 до {RATING_MAX}
                  </p>
                  <HBars
                    items={data.disciplines.map((d) => ({
                      id: d.discipline_id,
                      label: d.discipline_name,
                      value: d.avg_rating,
                      hint: `${d.students_count} студ.`,
                    }))}
                  />
                </Card>
              </div>
            </>
          )}
        </>
      )}
    </>
  );
}
