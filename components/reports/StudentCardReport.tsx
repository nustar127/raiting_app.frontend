"use client";
import { FileSearch, UserSearch } from "lucide-react";
import { useEffect, useState } from "react";
import { ErrorBanner, ReportHeader } from "@/components/reports/ReportHeader";
import { ExportMenu } from "@/components/reports/ExportMenu";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField, Select } from "@/components/ui/Field";
import { RatingBar } from "@/components/ui/RatingBar";
import { ApiError, api } from "@/lib/api";
import { formatDate, formatRating, RATING_MAX } from "@/lib/format";
import {
  defaultPeriodId,
  exportReport,
  type StudentCardReport,
} from "@/lib/reports";
import type { Group, Paginated, Period } from "@/lib/types";

interface StudentOption {
  id: number;
  full_name: string;
  record_book_number: string;
}
const placeText = (p: { rank: number | null; total: number }) =>
  p.rank === null ? "—" : `${p.rank} из ${p.total}`;

export function StudentCardReportView({ periods }: { periods: Period[] }) {
  const [periodId, setPeriodId] = useState(defaultPeriodId(periods));
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupId, setGroupId] = useState("");
  const [students, setStudents] = useState<StudentOption[] | null>(null);
  const [studentId, setStudentId] = useState("");

  const [data, setData] = useState<StudentCardReport | null>(null);
  const [params, setParams] = useState<{
    student_id: string;
    period_id: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Paginated<Group>>("/groups", { query: { per_page: 100 } })
      .then((r) => setGroups(r.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setStudentId("");
    setStudents(null);
    if (!groupId) return;
    let off = false;
    api<Paginated<StudentOption>>("/students", {
      query: {
        group_id: groupId,
        sort_by: "users.last_name",
        sort_dir: "asc",
        per_page: 100,
      },
    })
      .then((r) => {
        if (!off) setStudents(r.data);
      })
      .catch(() => {
        if (!off) setStudents([]);
      });
    return () => {
      off = true;
    };
  }, [groupId]);

  const generate = async () => {
    if (!studentId) {
      setError("Выберите студента.");
      return;
    }
    if (!periodId) {
      setError("Выберите период.");
      return;
    }
    setLoading(true);
    setError(null);
    const p = { student_id: studentId, period_id: periodId };
    try {
      const res = await api<{ data: StudentCardReport }>(
        "/reports/student-card",
        { query: p },
      );
      console.log(res);
      setData(res.data);
      setParams(p);
    } catch (e) {
      setData(null);
      setError(
        e instanceof ApiError
          ? (e.fieldError("student_id") ??
              e.fieldError("period_id") ??
              e.message)
          : "Не удалось сформировать отчёт.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Card className="no-print mb-6 p-5">
        <div className="grid items-end gap-4 md:grid-cols-2 xl:grid-cols-[1.3fr_1fr_1.6fr_auto]">
          <FormField label="Период" htmlFor="sc-period">
            <Select
              id="sc-period"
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
          <FormField label="Группа" htmlFor="sc-group">
            <Select
              id="sc-group"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
            >
              <option value="" disabled>
                Выберите группу...
              </option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Студент" htmlFor="sc-student">
            <Select
              id="sc-student"
              value={studentId}
              disabled={!groupId || !students?.length}
              onChange={(e) => setStudentId(e.target.value)}
            >
              <option value="" disabled>
                {!groupId
                  ? "Сначала выберите группу"
                  : students === null
                    ? "Загрузка..."
                    : students.length
                      ? "Выберите студента..."
                      : "В группе нет студентов"}
              </option>
              {students?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} ({s.record_book_number})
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
            icon={UserSearch}
            title="Отчёт ещё не сформирован"
            text="Выберите период, группу и студента, затем нажмите «Сформировать»."
          />
        </Card>
      )}

      {data && params && (
        <>
          <ReportHeader
            title="Карточка студента"
            period={data.period.name}
            generatedAt={data.generated_at}
            lines={[
              `${data.student.full_name} · зачётка ${data.student.record_book_number}`,
              [
                data.student.group ? `группа ${data.student.group.name}` : null,
                data.student.faculty?.short_name,
              ]
                .filter(Boolean)
                .join(" · "),
            ]}
            actions={
              <ExportMenu
                onPrint={() => window.print()}
                onExport={(f) => exportReport("student-card", params, f)}
              />
            }
          />

          <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="p-5">
              <p className="text-sm text-ink-soft">Совокупный рейтинг</p>
              <p className="mt-3 text-[32px] font-bold leading-none text-ink">
                {formatRating(data.cumulative_rating)}
                <span className="ml-1 text-base font-medium text-ink-soft">
                  / {RATING_MAX}
                </span>
              </p>
              <p className="mt-2 text-[13px] text-ink-soft">
                дисциплин: {data.disciplines_count}
              </p>
            </Card>
            {(
              [
                ["В группе", data.places.group],
                ["На курсе", data.places.course],
                ["На факультете", data.places.faculty],
              ] as const
            ).map(([label, p]) => (
              <Card key={label} className="p-5">
                <p className="text-sm text-ink-soft">
                  Место {label.toLowerCase()}
                </p>
                <p className="mt-3 text-[32px] font-bold leading-none text-ink">
                  {p.rank ?? "—"}
                  {p.rank !== null && (
                    <span className="ml-1 text-base font-medium text-ink-soft">
                      из {p.total}
                    </span>
                  )}
                </p>
              </Card>
            ))}
          </div>

          <h3 className="mb-3 text-lg font-bold text-ink">Дисциплины</h3>
          <div className="mb-8 space-y-4">
            {data.disciplines.length === 0 && (
              <Card>
                <EmptyState
                  icon={UserSearch}
                  title="Данные отсутствуют"
                  text="По студенту в этом периоде нет дисциплин."
                />
              </Card>
            )}
            {data.disciplines.map((d) => (
              <Card key={d.curriculum_id} className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-[#FAFBFD] px-5 py-4">
                  <div>
                    <p className="font-semibold text-ink">
                      {d.discipline_name}
                    </p>
                    <p className="font-mono text-[13px] text-ink-soft">
                      {d.discipline_code}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <RatingBar
                      value={d.final_rating}
                      admitted={d.is_admitted}
                    />
                    {d.final_rating === null ? (
                      <Badge tone="neutral">Нет оценок</Badge>
                    ) : d.is_admitted ? (
                      <Badge tone="success" dot>
                        Допущен
                      </Badge>
                    ) : (
                      <Badge tone="danger" dot>
                        Не допущен
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
                  {[...d.modules]
                    .sort((a, b) => a.order_number - b.order_number)
                    .map((m) => (
                      <div key={m.module_id}>
                        <p className="mb-1.5 text-[13px] text-ink-soft">
                          {m.module_name}
                        </p>
                        <RatingBar value={m.module_rating} width="w-full" />
                      </div>
                    ))}
                </div>
              </Card>
            ))}
          </div>

          <h3 className="mb-3 text-lg font-bold text-ink">Оценки</h3>
          <DataTable<StudentCardReport["grades"][number]>
            rows={data.grades}
            rowKey={(g) => g.id}
            empty={
              <EmptyState
                icon={UserSearch}
                title="Оценок нет"
                text="В выбранном периоде оценки не выставлялись."
              />
            }
            columns={[
              { key: "module", header: "Модуль", render: (g) => g.module_name },
              {
                key: "work",
                header: "Вид работы",
                render: (g) => (
                  <span className="font-semibold text-ink">
                    {g.work_type_name}
                  </span>
                ),
              },
              {
                key: "value",
                header: "Оценка",
                render: (g) => (
                  <span className="font-mono font-semibold">
                    {g.value}
                    <span className="font-normal text-ink-faint">/10</span>
                  </span>
                ),
              },
              {
                key: "late",
                header: "Просрочка",
                render: (g) =>
                  g.weeks_late > 0 ? (
                    <Badge tone="warning">{g.weeks_late} нед.</Badge>
                  ) : (
                    <span className="text-ink-faint">—</span>
                  ),
              },
              {
                key: "date",
                header: "Дата",
                render: (g) => (
                  <span className="font-mono text-[13px]">
                    {formatDate(g.date_assigned)}
                  </span>
                ),
              },
              {
                key: "teacher",
                header: "Преподаватель",
                render: (g) => g.teacher_full_name,
              },
            ]}
          />
        </>
      )}
    </>
  );
}
