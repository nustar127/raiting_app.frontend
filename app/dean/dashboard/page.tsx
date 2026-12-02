"use client";
import { LayoutDashboard, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Donut,
  Histogram,
  HBars,
  TrendChart,
} from "@/components/charts/Charts";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, StatCard } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField, Select } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatNumber, formatRating, RATING_MAX } from "@/lib/format";
import type { Group, Paginated, Period } from "@/lib/types";

interface DisciplineOption {
  id: number;
  name: string;
  code: string;
}
interface Dashboard {
  faculty: { id: number; name: string; short_name: string };
  period: { id: number; name: string; status: "open" | "closed" };
  stats: {
    avg_rating: number | null;
    students_count: number;
    admitted_count: number;
    not_admitted_count: number;
    groups_count: number;
    max_rating?: number | null;
    min_rating?: number | null;
  };
  groups: {
    group_id: number;
    group_name: string;
    students_count: number;
    avg_rating: number | null;
  }[];
  distribution?: Record<string, number>;
  dynamics?: {
    period: { id: number; name: string };
    avg_rating: number | null;
  }[];
  disciplines?: {
    discipline_id: number;
    discipline_name: string;
    avg_rating: number | null;
    students_count: number;
  }[];
  debts?: { without_debt: number; with_debt: number };
}

export default function DeanDashboardPage() {
  const { user } = useAuth();
  const facultyId =
    user?.profile && "faculty_id" in user.profile
      ? user.profile.faculty_id
      : null;

  const [periods, setPeriods] = useState<Period[] | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [disciplines, setDisciplines] = useState<DisciplineOption[]>([]);
  const [periodId, setPeriodId] = useState("");
  const [course, setCourse] = useState("");
  const [groupId, setGroupId] = useState("");
  const [disciplineId, setDisciplineId] = useState("");

  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Paginated<Period>>("/periods", { query: { per_page: 100 } })
      .then((r) => {
        const list = [...r.data].sort((a, b) =>
          b.start_date.localeCompare(a.start_date),
        );
        setPeriods(list);
        const first = list.find((p) => p.status === "open") ?? list[0];
        if (first) setPeriodId(String(first.id));
      })
      .catch((e) => {
        setPeriods([]);
        setError(
          e instanceof ApiError ? e.message : "Не удалось загрузить периоды.",
        );
      });
    if (!facultyId) return;
    api<Paginated<Group>>("/groups", {
      query: { faculty_id: facultyId, per_page: 100 },
    })
      .then((r) => setGroups(r.data))
      .catch(() => {});
    api<Paginated<DisciplineOption>>("/disciplines", {
      query: { faculty_id: facultyId, per_page: 100 },
    })
      .then((r) => setDisciplines(r.data))
      .catch(() => {});
  }, [facultyId]);

  const visibleGroups = useMemo(
    () => groups.filter((g) => !course || String(g.current_course) === course),
    [groups, course],
  );

  const seq = useRef(0);
  const load = useCallback(async () => {
    if (!facultyId || !periodId) return;
    const id = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ data: Dashboard }>(
        `/dashboard/faculty/${facultyId}`,
        {
          query: {
            period_id: periodId,
            course,
            group_id: groupId,
            discipline_id: disciplineId,
          },
        },
      );
      if (id === seq.current) setData(res.data);
    } catch (e) {
      if (id === seq.current) {
        setData(null);
        setError(
          e instanceof ApiError ? e.message : "Не удалось загрузить дашборд.",
        );
      }
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [facultyId, periodId, course, groupId, disciplineId]);
  useEffect(() => {
    load();
  }, [load]);

  const filtered = !!(course || groupId || disciplineId);
  const reset = () => {
    setCourse("");
    setGroupId("");
    setDisciplineId("");
  };

  if (!facultyId) {
    return (
      <>
        <PageHeader title="Дашборд факультета" />
        <Card>
          <EmptyState
            icon={LayoutDashboard}
            title="Факультет не определён"
            text="Обратитесь к администратору: ваша учётная запись не привязана к факультету."
          />
        </Card>
      </>
    );
  }

  const s = data?.stats;
  const admittedPct =
    s && s.students_count > 0
      ? Math.round((s.admitted_count / s.students_count) * 100)
      : null;
  const debts =
    data?.debts ??
    (s
      ? { without_debt: s.admitted_count, with_debt: s.not_admitted_count }
      : null);
  const distribution = data?.distribution
    ? Object.entries(data.distribution).map(([label, value]) => ({
        label,
        value,
      }))
    : [];
  const dynamics = (data?.dynamics ?? []).map((d) => ({
    label: d.period.name,
    value: d.avg_rating,
  }));
  const empty = !!s && s.students_count === 0;

  return (
    <>
      <PageHeader
        title="Дашборд факультета"
        description={
          data
            ? `${data.faculty.name} · рейтинг по шкале до ${RATING_MAX} баллов`
            : "Показатели рейтинга студентов факультета"
        }
        aside={
          data &&
          (data.period.status === "open" ? (
            <Badge tone="success" dot>
              Период открыт
            </Badge>
          ) : (
            <Badge tone="neutral" dot>
              Период закрыт
            </Badge>
          ))
        }
      />

      <Card className="mb-6 p-5">
        <div className="grid items-end gap-4 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1.4fr_auto]">
          <FormField label="Период" htmlFor="d-period">
            <Select
              id="d-period"
              value={periodId}
              disabled={!periods?.length}
              onChange={(e) => setPeriodId(e.target.value)}
            >
              {!periods && <option>Загрузка...</option>}
              {periods?.length === 0 && <option value="">Нет периодов</option>}
              {periods?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Курс" htmlFor="d-course">
            <Select
              id="d-course"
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
          <FormField label="Группа" htmlFor="d-group">
            <Select
              id="d-group"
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
          <FormField label="Дисциплина" htmlFor="d-discipline">
            <Select
              id="d-discipline"
              value={disciplineId}
              onChange={(e) => setDisciplineId(e.target.value)}
            >
              <option value="">Все дисциплины</option>
              {disciplines.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} — {d.name}
                </option>
              ))}
            </Select>
          </FormField>
          <Button
            variant="outline"
            icon={RotateCcw}
            disabled={!filtered}
            onClick={reset}
          >
            Сбросить
          </Button>
        </div>
      </Card>

      {error && !data && (
        <Card>
          <EmptyState
            icon={LayoutDashboard}
            title="Не удалось загрузить дашборд"
            text={error}
            action={
              <Button variant="outline" onClick={load}>
                Повторить
              </Button>
            }
          />
        </Card>
      )}

      {!error && !data && (
        <div className="space-y-5">
          <div className="grid gap-5 md:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32 w-full rounded-card" />
            ))}
          </div>
          <div className="grid gap-5 xl:grid-cols-2">
            <Skeleton className="h-80 w-full rounded-card" />
            <Skeleton className="h-80 w-full rounded-card" />
          </div>
        </div>
      )}

      {data && s && (
        <div
          className={
            loading ? "opacity-60 transition-opacity" : "transition-opacity"
          }
          aria-busy={loading}
        >
          <div className="mb-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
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
              hint={
                s.max_rating != null && s.min_rating != null
                  ? `от ${formatRating(s.min_rating)} до ${formatRating(s.max_rating)}`
                  : "по выбранным фильтрам"
              }
            />
            <StatCard
              label="Студентов"
              value={formatNumber(s.students_count)}
              hint={`групп: ${s.groups_count}`}
            />
            <StatCard
              label="Допущены"
              value={formatNumber(s.admitted_count)}
              hint={
                admittedPct === null ? undefined : `${admittedPct}% студентов`
              }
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

          {empty ? (
            <Card>
              <EmptyState
                icon={LayoutDashboard}
                title="Данные отсутствуют"
                text="По выбранным фильтрам нет студентов с рейтингом. Измените период или фильтры."
                action={
                  filtered ? (
                    <Button variant="outline" onClick={reset}>
                      Сбросить фильтры
                    </Button>
                  ) : undefined
                }
              />
            </Card>
          ) : (
            <div className="grid gap-6 xl:grid-cols-2">
              <Card className="p-6">
                <h2 className="text-lg font-bold text-ink">
                  Распределение студентов по рейтингу
                </h2>
                <p className="mb-4 mt-0.5 text-sm text-ink-soft">
                  Число студентов в каждом диапазоне баллов
                </p>
                {distribution.length ? (
                  <Histogram data={distribution} />
                ) : (
                  <p className="py-12 text-center text-sm text-ink-soft">
                    Нет данных для построения.
                  </p>
                )}
              </Card>

              <Card className="p-6">
                <h2 className="text-lg font-bold text-ink">
                  Допуск к аттестации
                </h2>
                <p className="mb-6 mt-0.5 text-sm text-ink-soft">
                  Студенты без нулевых модулей и с задолженностями
                </p>
                {debts ? (
                  <Donut
                    parts={[
                      {
                        label: "Допущены",
                        value: debts.without_debt,
                        color: "#0F7A4A",
                      },
                      {
                        label: "Не допущены",
                        value: debts.with_debt,
                        color: "#C8102E",
                      },
                    ]}
                  />
                ) : (
                  <p className="py-12 text-center text-sm text-ink-soft">
                    Нет данных для построения.
                  </p>
                )}
              </Card>

              <Card className="p-6">
                <h2 className="text-lg font-bold text-ink">
                  Динамика среднего рейтинга
                </h2>
                <p className="mb-4 mt-0.5 text-sm text-ink-soft">
                  Средний рейтинг факультета по периодам
                </p>
                {dynamics.length ? (
                  <TrendChart points={dynamics} />
                ) : (
                  <p className="py-12 text-center text-sm text-ink-soft">
                    Нет данных для построения.
                  </p>
                )}
              </Card>

              <Card className="p-6">
                <h2 className="text-lg font-bold text-ink">
                  Средний рейтинг по дисциплинам
                </h2>
                <p className="mb-5 mt-0.5 text-sm text-ink-soft">
                  Шкала от 0 до {RATING_MAX}
                </p>
                {data.disciplines?.length ? (
                  <HBars
                    items={data.disciplines.map((d) => ({
                      id: d.discipline_id,
                      label: d.discipline_name,
                      value: d.avg_rating,
                      hint: `${d.students_count} студ.`,
                    }))}
                  />
                ) : (
                  <p className="py-12 text-center text-sm text-ink-soft">
                    Нет данных для построения.
                  </p>
                )}
              </Card>

              <Card className="p-6 xl:col-span-2">
                <h2 className="text-lg font-bold text-ink">
                  Средний рейтинг по группам
                </h2>
                <p className="mb-5 mt-0.5 text-sm text-ink-soft">
                  Сравнение групп выбранного периода
                </p>
                {data.groups.length ? (
                  <HBars
                    items={data.groups.map((g) => ({
                      id: g.group_id,
                      label: `Группа ${g.group_name}`,
                      value: g.avg_rating,
                      hint: `${g.students_count} студ.`,
                    }))}
                  />
                ) : (
                  <p className="py-8 text-center text-sm text-ink-soft">
                    Групп нет.
                  </p>
                )}
              </Card>
            </div>
          )}
        </div>
      )}
    </>
  );
}
