"use client";
import { RefreshCw, Search, Trophy } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, StatCard } from "@/components/ui/Card";
import {
  DataTable,
  type Column,
  type SortState,
} from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Checkbox, FormField, Input, Select } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { ProgressBar, Skeleton } from "@/components/ui/Skeleton";
import { ApiError, api } from "@/lib/api";
import {
  formatNumber,
  formatRating,
  RATING_MAX,
  ratingPercent,
} from "@/lib/format";
import type { Assignment } from "@/lib/grades";
import type { Paginated } from "@/lib/types";

interface StudentRating {
  rank: number | null;
  student_id: number;
  full_name: string;
  record_book_number: string;
  module_ratings: { module_id: number; module_rating: number | null }[];
  final_rating: number | null;
  is_admitted: boolean;
}

interface CurriculumRating {
  curriculum: {
    id: number;
    course_number: number;
    semester_number: number;
    discipline: { id: number; name: string; code: string };
    group: { id: number; name: string; current_course: number };
  };
  period: { id: number; name: string; status: "open" | "closed" };
  modules: { id: number; name: string; order_number: number }[];
  students: StudentRating[];
  summary: {
    students_count: number;
    avg_rating: number | null;
    admitted_count: number;
    not_admitted_count: number;
  };
}

const assignmentLabel = (a: Assignment) =>
  `${a.curriculum.discipline.code} · ${a.curriculum.group.name} · ${a.period.name}`;

/** Ячейка рейтинга: число + полоска от максимума (90) */
function RatingCell({
  value,
  tone,
}: {
  value: number | null;
  tone?: "primary" | "danger" | "success";
}) {
  if (value === null) return <span className="text-ink-faint">—</span>;
  const zero = value === 0;
  return (
    <div className="w-28">
      <span
        className={`font-mono text-sm font-semibold ${zero ? "text-danger" : "text-ink"}`}
      >
        {formatRating(value)}
      </span>
      <span className="font-mono text-xs text-ink-faint"> / {RATING_MAX}</span>
      <ProgressBar
        value={ratingPercent(value)}
        tone={zero ? "danger" : (tone ?? "primary")}
        className="mt-1.5"
      />
    </div>
  );
}

function RankBadge({ rank }: { rank: number | null }) {
  if (rank === null) return <span className="text-ink-faint">—</span>;
  const top = rank <= 3;
  return (
    <span
      className={`grid h-8 min-w-8 place-items-center rounded-full px-2 font-mono text-sm font-bold ${top ? "bg-primary text-white" : "bg-neutral-bg text-neutral-fg"}`}
    >
      {rank}
    </span>
  );
}

export default function TeacherRatingPage() {
  const [assignments, setAssignments] = useState<Assignment[] | null>(null);
  const [assignmentId, setAssignmentId] = useState("");
  const [data, setData] = useState<CurriculumRating | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [sort, setSort] = useState<SortState>({ key: "rank", dir: "asc" });
  const [search, setSearch] = useState("");
  const [onlyNotAdmitted, setOnlyNotAdmitted] = useState(false);

  // Дисциплины преподавателя; открытые периоды — первыми
  useEffect(() => {
    api<Paginated<Assignment>>("/teacher-assignments", {
      query: { per_page: 100 },
    })
      .then((r) => {
        const list = [...r.data].sort((a, b) =>
          a.period.status === b.period.status
            ? b.period.start_date.localeCompare(a.period.start_date)
            : a.period.status === "open"
              ? -1
              : 1,
        );
        setAssignments(list);
        if (list[0]) setAssignmentId(String(list[0].id));
      })
      .catch((e) => {
        setAssignments([]);
        setLoadError(
          e instanceof ApiError
            ? e.message
            : "Не удалось загрузить дисциплины.",
        );
      });
  }, []);

  const assignment =
    assignments?.find((a) => String(a.id) === assignmentId) ?? null;

  const seq = useRef(0);
  const load = useCallback(async () => {
    if (!assignment) return;
    const id = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ data: CurriculumRating }>(
        `/ratings/curricula/${assignment.curriculum_id}`,
        {
          query: {
            period_id: assignment.period_id,
            sort_by: sort.key,
            sort_dir: sort.dir,
          },
        },
      );
      if (id === seq.current) setData(res.data);
    } catch (e) {
      if (id === seq.current) {
        setData(null);
        setError(
          e instanceof ApiError ? e.message : "Не удалось загрузить рейтинг.",
        );
      }
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [assignment, sort]);

  useEffect(() => {
    load();
  }, [load]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.students ?? [])
      .filter(
        (s) =>
          !q ||
          `${s.full_name} ${s.record_book_number}`.toLowerCase().includes(q),
      )
      .filter((s) => !onlyNotAdmitted || !s.is_admitted);
  }, [data, search, onlyNotAdmitted]);

  const columns: Column<StudentRating>[] = [
    {
      key: "rank",
      header: "Место",
      sortable: true,
      className: "w-24",
      render: (s) => <RankBadge rank={s.rank} />,
    },
    {
      key: "full_name",
      header: "Студент",
      sortable: true,
      render: (s) => (
        <div>
          <div className="font-semibold text-ink">{s.full_name}</div>
          <div className="font-mono text-[13px] text-ink-soft">
            {s.record_book_number}
          </div>
        </div>
      ),
    },
    ...(data?.modules ?? []).map<Column<StudentRating>>((m) => ({
      key: `m${m.id}`,
      header: m.name,
      render: (s) => (
        <RatingCell
          value={
            s.module_ratings.find((r) => r.module_id === m.id)?.module_rating ??
            null
          }
        />
      ),
    })),
    {
      key: "final_rating",
      header: "Итоговый рейтинг",
      sortable: true,
      render: (s) => (
        <RatingCell
          value={s.final_rating}
          tone={s.is_admitted ? "success" : "danger"}
        />
      ),
    },
    {
      key: "admitted",
      header: "Допуск",
      render: (s) =>
        s.final_rating === null ? (
          <Badge tone="neutral">Нет оценок</Badge>
        ) : s.is_admitted ? (
          <Badge tone="success" dot>
            Допущен
          </Badge>
        ) : (
          <Badge tone="danger" dot>
            Не допущен
          </Badge>
        ),
    },
  ];

  const hasRatings = data?.students.some((s) => s.rank !== null) ?? false;
  const noAssignments = assignments !== null && assignments.length === 0;
  const s = data?.summary;

  return (
    <>
      <PageHeader
        title="Рейтинг по дисциплине"
        description="Рейтинг студентов группы по вашей дисциплине за выбранный период"
      />

      {noAssignments ? (
        <Card>
          <EmptyState
            icon={Trophy}
            title={
              loadError
                ? "Не удалось загрузить дисциплины"
                : "Дисциплины не закреплены"
            }
            text={
              loadError ??
              "Привязку преподавателя к дисциплине выполняет администратор в разделе «Учебные планы»."
            }
          />
        </Card>
      ) : (
        <>
          <Card className="mb-6 p-5">
            <div className="grid items-end gap-4 md:grid-cols-[1fr_auto]">
              <FormField
                label="Дисциплина, группа и период"
                htmlFor="r-assignment"
              >
                <Select
                  id="r-assignment"
                  value={assignmentId}
                  disabled={!assignments}
                  onChange={(e) => {
                    setAssignmentId(e.target.value);
                    setData(null);
                    setSearch("");
                    setOnlyNotAdmitted(false);
                  }}
                >
                  {!assignments && <option>Загрузка...</option>}
                  {assignments?.map((a) => (
                    <option key={a.id} value={a.id}>
                      {assignmentLabel(a)}
                    </option>
                  ))}
                </Select>
              </FormField>
              <div className="flex items-center gap-3">
                {data &&
                  (data.period.status === "open" ? (
                    <Badge tone="success" dot>
                      Период открыт
                    </Badge>
                  ) : (
                    <Badge tone="neutral" dot>
                      Период закрыт
                    </Badge>
                  ))}
                <Button
                  variant="outline"
                  icon={RefreshCw}
                  loading={loading}
                  onClick={load}
                >
                  Обновить
                </Button>
              </div>
            </div>
            {data && (
              <p className="mt-3 text-[13px] text-ink-soft">
                {data.curriculum.discipline.name} · группа{" "}
                <span className="font-mono">{data.curriculum.group.name}</span>{" "}
                · {data.curriculum.course_number} курс ·{" "}
                {data.curriculum.semester_number} семестр. Рейтинг считается по
                шкале до {RATING_MAX} баллов и пересчитывается после ввода
                оценок.
              </p>
            )}
          </Card>

          {error && (
            <Card>
              <EmptyState
                icon={Trophy}
                title="Не удалось загрузить рейтинг"
                text={error}
                action={
                  <Button variant="outline" onClick={load}>
                    Повторить
                  </Button>
                }
              />
            </Card>
          )}

          {!data && !error && (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-32 w-full rounded-card" />
                ))}
              </div>
              <Skeleton className="h-72 w-full rounded-card" />
            </div>
          )}

          {data && s && (
            <>
              <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Студентов в группе"
                  value={formatNumber(s.students_count)}
                  hint={`группа ${data.curriculum.group.name}`}
                />
                <StatCard
                  label="Средний рейтинг"
                  value={
                    <>
                      {formatRating(s.avg_rating)}
                      <span className="ml-1 text-base font-medium text-ink-soft">
                        / {RATING_MAX}
                      </span>
                    </>
                  }
                  hint="по дисциплине"
                />
                <StatCard
                  label="Допущены"
                  value={formatNumber(s.admitted_count)}
                  hint="все модули выше 0"
                  badge={
                    <Badge tone="success" dot>
                      Допуск
                    </Badge>
                  }
                />
                <StatCard
                  label="Не допущены"
                  value={formatNumber(s.not_admitted_count)}
                  hint="есть модуль с рейтингом 0"
                  badge={
                    <Badge tone="danger" dot>
                      Нет допуска
                    </Badge>
                  }
                />
              </div>

              <Card className="mb-5 flex flex-wrap items-center justify-between gap-4 p-4">
                <div className="w-full sm:w-80">
                  <Input
                    icon={Search}
                    placeholder="Поиск по ФИО или зачётке..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Поиск"
                  />
                </div>
                <Checkbox
                  checked={onlyNotAdmitted}
                  onChange={setOnlyNotAdmitted}
                  label="Только не допущенные"
                />
              </Card>

              <DataTable<StudentRating>
                rows={rows}
                rowKey={(r) => r.student_id}
                columns={columns}
                sort={sort}
                onSort={setSort}
                rowClassName={(r) =>
                  !r.is_admitted && r.final_rating !== null
                    ? "bg-[#FFFAFA]"
                    : undefined
                }
                empty={
                  <EmptyState
                    icon={Trophy}
                    title={
                      data.students.length === 0
                        ? "В группе нет студентов"
                        : "Студенты не найдены"
                    }
                    text={
                      data.students.length === 0
                        ? undefined
                        : "Измените условия поиска или фильтр."
                    }
                  />
                }
                footer={{
                  page: 1,
                  lastPage: 1,
                  total: data.students.length,
                  shown: rows.length,
                  noun: "студентов",
                  onPage: () => {},
                }}
              />

              {!hasRatings && data.students.length > 0 && (
                <p className="mt-4 text-sm text-ink-soft">
                  Рейтинг пока не рассчитан: внесите оценки в разделе «Мои
                  дисциплины».
                </p>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}
