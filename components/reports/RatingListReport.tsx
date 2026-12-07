"use client";
import { FileSearch, ListOrdered } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ErrorBanner, ReportHeader } from "@/components/reports/ReportHeader";
import { ExportMenu } from "@/components/reports/ExportMenu";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField, Select } from "@/components/ui/Field";
import { RatingBar } from "@/components/ui/RatingBar";
import { ApiError, api, type Query } from "@/lib/api";
import {
  defaultPeriodId,
  exportReport,
  type RatingListReport,
} from "@/lib/reports";
import type { Group, Paginated, Period } from "@/lib/types";

const PER_PAGE = 50;

export function RatingListReportView({ periods }: { periods: Period[] }) {
  const [periodId, setPeriodId] = useState(defaultPeriodId(periods));
  const [course, setCourse] = useState("");
  const [groupId, setGroupId] = useState("");
  const [sortBy, setSortBy] = useState("calculated_value");
  const [sortDir, setSortDir] = useState("desc");
  const [groups, setGroups] = useState<Group[]>([]);

  const [applied, setApplied] = useState<Query | null>(null);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<RatingListReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Paginated<Group>>("/groups", { query: { per_page: 100 } })
      .then((r) => setGroups(r.data))
      .catch(() => {});
  }, []);

  const seq = useRef(0);
  useEffect(() => {
    if (!applied) return;
    const id = ++seq.current;
    setLoading(true);
    setError(null);
    api<{ data: RatingListReport }>("/reports/rating-list", {
      query: { ...applied, page, per_page: PER_PAGE },
    })
      .then((r) => {
        console.log(r);
        if (id === seq.current) setData(r.data);
      })
      .catch((e) => {
        if (id !== seq.current) return;
        setData(null);
        setError(
          e instanceof ApiError
            ? (e.fieldError("period_id") ?? e.message)
            : "Не удалось сформировать отчёт.",
        );
      })
      .finally(() => {
        if (id === seq.current) setLoading(false);
      });
  }, [applied, page]);

  const generate = () => {
    if (!periodId) {
      setError("Выберите период.");
      return;
    }
    setPage(1);
    setApplied({
      period_id: periodId,
      course,
      group_id: groupId,
      sort_by: sortBy,
      sort_dir: sortDir,
    });
  };

  const visibleGroups = groups.filter(
    (g) => !course || String(g.current_course) === course,
  );
  const groupName = groups.find(
    (g) => String(g.id) === applied?.group_id,
  )?.name;
  const lines = applied
    ? [
        [
          applied.course ? `${applied.course} курс` : "Все курсы",
          groupName ? `группа ${groupName}` : "все группы",
        ].join(" · "),
      ]
    : [];

  return (
    <>
      <Card className="no-print mb-6 p-5">
        <div className="grid items-end gap-4 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1.2fr_1fr_auto]">
          <FormField label="Период" htmlFor="rl-period">
            <Select
              id="rl-period"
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
          <FormField label="Курс" htmlFor="rl-course">
            <Select
              id="rl-course"
              value={course}
              onChange={(e) => {
                setCourse(e.target.value);
                setGroupId("");
              }}
            >
              <option value="">Все курсы</option>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} курс
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Группа" htmlFor="rl-group">
            <Select
              id="rl-group"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
            >
              <option value="">Все группы</option>
              {visibleGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Сортировка" htmlFor="rl-sort">
            <Select
              id="rl-sort"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setSortDir(
                  e.target.value === "calculated_value" ? "desc" : "asc",
                );
              }}
            >
              <option value="calculated_value">По рейтингу</option>
              <option value="last_name">По фамилии</option>
              <option value="record_book_number">По номеру зачётки</option>
            </Select>
          </FormField>
          <FormField label="Порядок" htmlFor="rl-dir">
            <Select
              id="rl-dir"
              value={sortDir}
              onChange={(e) => setSortDir(e.target.value)}
            >
              <option value="desc">По убыванию</option>
              <option value="asc">По возрастанию</option>
            </Select>
          </FormField>
          <Button icon={FileSearch} loading={loading} onClick={generate}>
            Сформировать
          </Button>
        </div>
      </Card>

      {error && <ErrorBanner>{error}</ErrorBanner>}

      {!applied && !error && (
        <Card className="no-print">
          <EmptyState
            icon={ListOrdered}
            title="Отчёт ещё не сформирован"
            text="Выберите параметры и нажмите «Сформировать»."
          />
        </Card>
      )}

      {data && (
        <>
          <ReportHeader
            title="Рейтинговый список студентов"
            period={data.period?.name ?? "Осенний семестр 2026/2027"}
            generatedAt={data.generated_at}
            lines={lines}
            actions={
              <ExportMenu
                disabled={loading}
                onPrint={() => window.print()}
                onExport={(f) => exportReport("rating-list", applied!, f)}
              />
            }
          />
          <DataTable<RatingListReport["items"][number]>
            rows={data.items}
            rowKey={(r) => r.student_id}
            loading={loading && data.items.length === 0}
            empty={
              <EmptyState
                icon={ListOrdered}
                title="Данные отсутствуют"
                text="По выбранным параметрам студентов с рейтингом нет."
              />
            }
            columns={[
              {
                key: "rank",
                header: "Место",
                className: "w-20",
                render: (r) => (
                  <span className="font-mono text-sm font-semibold">
                    {r.rank ?? "—"}
                  </span>
                ),
              },
              {
                key: "name",
                header: "Студент",
                render: (r) => (
                  <span className="font-semibold text-ink">{r.full_name}</span>
                ),
              },
              {
                key: "book",
                header: "Зачётка",
                render: (r) => (
                  <span className="font-mono text-[13px]">
                    {r.record_book_number}
                  </span>
                ),
              },
              {
                key: "group",
                header: "Группа",
                render: (r) => (
                  <span className="font-mono text-[13px]">{r.group_name}</span>
                ),
              },
              {
                key: "rating",
                header: "Рейтинг",
                render: (r) => (
                  <RatingBar value={r.cumulative_value} width="w-36" />
                ),
              },
              {
                key: "disc",
                header: "Дисциплин",
                render: (r) => (
                  <span className="font-mono text-[13px]">
                    {r.disciplines_count}
                  </span>
                ),
              },
            ]}
            footer={{
              page: data.pagination.current_page,
              lastPage: data.pagination.last_page,
              total: data.pagination.total,
              shown: data.items.length,
              noun: "студентов",
              onPage: setPage,
            }}
          />
          {data.pagination.last_page > 1 && (
            <p className="no-print mt-3 text-[13px] text-ink-soft">
              На печать выводится текущая страница. Для полного списка
              используйте экспорт.
            </p>
          )}
        </>
      )}
    </>
  );
}
