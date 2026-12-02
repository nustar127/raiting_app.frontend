"use client";
import { Award, Building2, GraduationCap, Info, Users } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { ApiError, api } from "@/lib/api";
import { formatRating, RATING_MAX } from "@/lib/format";
import { useStudentId, type Place } from "@/lib/student";
import type { Paginated, Period } from "@/lib/types";

interface Avg {
  avg_rating: number | null;
  students_count: number;
}
interface Comparison {
  period: { id: number; name: string; status: "open" | "closed" };
  own: {
    cumulative_rating: number | null;
    places: { group: Place; course: Place; faculty: Place };
  };
  averages: { group: Avg; course: Avg; faculty: Avg };
  disciplines: {
    curriculum_id: number;
    discipline_name: string;
    own_rating: number | null;
    group_avg: number | null;
    course_avg: number | null;
  }[];
  insufficient_data: boolean;
}

const pct = (v: number | null) =>
  v === null ? 0 : Math.max(0, Math.min(100, (v / RATING_MAX) * 100));

/** Строка сравнения: полоса «мой рейтинг» + метка среднего */
function CompareRow({
  label,
  own,
  avg,
  note,
}: {
  label: ReactNode;
  own: number | null;
  avg: number | null;
  note?: string;
}) {
  const diff =
    own !== null && avg !== null ? Math.round((own - avg) * 10) / 10 : null;
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-ink">{label}</span>
        <div className="flex items-center gap-3 text-[13px]">
          <span className="text-ink-soft">
            Вы: <b className="font-mono text-ink">{formatRating(own)}</b>
          </span>
          <span className="text-ink-soft">
            Среднее:{" "}
            <b className="font-mono text-ink">
              {avg === null ? "—" : formatRating(avg)}
            </b>
          </span>
          {diff !== null && (
            <Badge tone={diff >= 0 ? "success" : "danger"}>
              {diff > 0 ? "+" : ""}
              {diff.toFixed(1)}
            </Badge>
          )}
        </div>
      </div>
      <div className="relative h-3 rounded-full bg-[#E9ECF5]">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${pct(own)}%` }}
        />
        {avg !== null && (
          <span
            title={`Среднее: ${formatRating(avg)}`}
            className="absolute top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-ink"
            style={{ left: `calc(${pct(avg)}% - 2px)` }}
          />
        )}
      </div>
      {avg === null && (
        <p className="mt-1.5 text-[13px] text-ink-soft">
          {note ?? "Недостаточно данных для среднего значения."}
        </p>
      )}
    </div>
  );
}

function PlaceCard({
  icon: Icon,
  title,
  place,
}: {
  icon: typeof Users;
  title: string;
  place: Place;
}) {
  const has = place.rank !== null && place.total > 0;
  const better =
    has && place.total > 1
      ? Math.round(((place.total - place.rank!) / (place.total - 1)) * 100)
      : null;
  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 text-sm text-ink-soft">
        <Icon className="h-4 w-4 text-primary" />
        {title}
      </div>
      <div className="mt-4 text-[40px] font-bold leading-none tracking-tight text-ink">
        {has ? place.rank : "—"}
        {has && (
          <span className="ml-1.5 text-lg font-medium text-ink-soft">
            из {place.total}
          </span>
        )}
      </div>
      <p className="mt-2 text-sm text-ink-soft">
        {!has
          ? "Рейтинга пока нет"
          : better === null
            ? "Вы единственный в списке"
            : `Впереди ${better}% студентов`}
      </p>
    </Card>
  );
}

export default function StudentRatingPage() {
  const studentId = useStudentId();
  const [periods, setPeriods] = useState<Period[]>([]);
  const [periodId, setPeriodId] = useState("");
  const [data, setData] = useState<Comparison | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Paginated<Period>>("/periods", { query: { per_page: 100 } })
      .then((r) =>
        setPeriods(
          [...r.data].sort((a, b) => b.start_date.localeCompare(a.start_date)),
        ),
      )
      .catch(() => setPeriods([]));
  }, []);

  const load = useCallback(async () => {
    if (!studentId) return;
    setError(null);
    setData(null);
    try {
      const res = await api<{ data: Comparison }>(
        `/ratings/students/${studentId}/comparison`,
        { query: { period_id: periodId } },
      );
      setData(res.data);
    } catch (e) {
      setError(
        e instanceof ApiError ? e.message : "Не удалось загрузить рейтинг.",
      );
    }
  }, [studentId, periodId]);
  useEffect(() => {
    load();
  }, [load]);

  if (!studentId) {
    return (
      <>
        <PageHeader title="Личный рейтинг" />
        <Card>
          <EmptyState
            icon={Award}
            title="Профиль студента не найден"
            text="Обратитесь к администратору: к вашей учётной записи не привязан студент."
          />
        </Card>
      </>
    );
  }

  const selected = periodId || (data ? String(data.period.id) : "");
  const own = data?.own.cumulative_rating ?? null;

  return (
    <>
      <PageHeader
        title="Личный рейтинг"
        description="Ваше место в группе, на курсе и на факультете и сравнение со средними значениями"
        aside={
          periods.length > 0 && (
            <div className="w-72">
              <Select
                value={selected}
                onChange={(e) => setPeriodId(e.target.value)}
                aria-label="Период"
              >
                {periods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
          )
        }
      />

      {error && (
        <Card>
          <EmptyState
            icon={Award}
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

      {!error && !data && (
        <div className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-40 w-full rounded-card" />
            ))}
          </div>
          <Skeleton className="h-64 w-full rounded-card" />
        </div>
      )}

      {data && (
        <>
          <div className="mb-6 grid gap-5 lg:grid-cols-3">
            <PlaceCard
              icon={Users}
              title="Место в группе"
              place={data.own.places.group}
            />
            <PlaceCard
              icon={GraduationCap}
              title="Место на курсе"
              place={data.own.places.course}
            />
            <PlaceCard
              icon={Building2}
              title="Место на факультете"
              place={data.own.places.faculty}
            />
          </div>

          {own === null ? (
            <Card>
              <EmptyState
                icon={Award}
                title="Рейтинг пока не рассчитан"
                text="Как только преподаватели выставят оценки, здесь появится сравнение со средними значениями."
              />
            </Card>
          ) : (
            <div className="grid gap-6 xl:grid-cols-2">
              <Card className="p-6">
                <h2 className="text-lg font-bold text-ink">
                  Совокупный рейтинг
                </h2>
                <p className="mt-0.5 mb-5 text-sm text-ink-soft">
                  Ваш рейтинг:{" "}
                  <b className="font-mono text-ink">{formatRating(own)}</b> из{" "}
                  {RATING_MAX}. Чёрная метка — среднее значение.
                </p>
                <div className="space-y-6">
                  <CompareRow
                    label={
                      <span className="inline-flex items-center gap-2">
                        <Users className="h-4 w-4 text-ink-soft" />
                        Моя группа
                      </span>
                    }
                    own={own}
                    avg={data.averages.group.avg_rating}
                    note="В группе меньше трёх студентов с рейтингом: среднее скрыто, чтобы не раскрывать чужие результаты."
                  />
                  <CompareRow
                    label={
                      <span className="inline-flex items-center gap-2">
                        <GraduationCap className="h-4 w-4 text-ink-soft" />
                        Мой курс
                      </span>
                    }
                    own={own}
                    avg={data.averages.course.avg_rating}
                  />
                  <CompareRow
                    label={
                      <span className="inline-flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-ink-soft" />
                        Мой факультет
                      </span>
                    }
                    own={own}
                    avg={data.averages.faculty.avg_rating}
                  />
                </div>
              </Card>

              <Card className="p-6">
                <h2 className="text-lg font-bold text-ink">По дисциплинам</h2>
                <p className="mt-0.5 mb-5 text-sm text-ink-soft">
                  Сравнение с группой по каждой дисциплине
                </p>
                {data.disciplines.length === 0 ? (
                  <p className="py-6 text-center text-sm text-ink-soft">
                    Данных по дисциплинам пока нет.
                  </p>
                ) : (
                  <div className="space-y-6">
                    {data.disciplines.map((d) => (
                      <CompareRow
                        key={d.curriculum_id}
                        label={d.discipline_name}
                        own={d.own_rating}
                        avg={d.group_avg}
                      />
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}

          <p className="mt-5 flex items-start gap-2 text-[13px] text-ink-soft">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            Сравнение обезличено: показываются только средние значения, без имён
            и оценок других студентов.
          </p>
        </>
      )}
    </>
  );
}
