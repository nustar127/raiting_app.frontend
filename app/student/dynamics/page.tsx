"use client";
import { Award, TrendingDown, TrendingUp, Trophy } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { ApiError, api } from "@/lib/api";
import { formatRating, RATING_MAX } from "@/lib/format";
import { useStudentId, type Place } from "@/lib/student";

interface HistoryItem {
  period: {
    id: number;
    name: string;
    academic_year: number;
    semester: number;
    status: "open" | "closed";
    start_date: string;
  };
  cumulative_rating: number | null;
  disciplines_count: number;
  is_admitted_anywhere: boolean;
  places: { group: Place; course: Place; faculty: Place };
}

const shortLabel = (p: HistoryItem["period"]) =>
  `${p.semester} сем. ${p.academic_year}/${String((p.academic_year + 1) % 100).padStart(2, "0")}`;
const placeText = (p: Place) =>
  p.rank === null ? "—" : `${p.rank} из ${p.total}`;

/** Линейный график: ось Y 0–90, пустые периоды разрывают линию */
function LineChart({ items }: { items: HistoryItem[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 800,
    H = 320,
    L = 48,
    R = 24,
    T = 20,
    B = 56;
  const iw = W - L - R,
    ih = H - T - B;
  const x = (i: number) =>
    items.length === 1 ? L + iw / 2 : L + (i * iw) / (items.length - 1);
  const y = (v: number) => T + ih - (v / RATING_MAX) * ih;
  const ticks = [0, 30, 60, 90];

  // Сегменты линии между подряд идущими периодами с рейтингом
  const segments: string[] = [];
  let cur: string[] = [];
  items.forEach((it, i) => {
    if (it.cumulative_rating === null) {
      if (cur.length > 1) segments.push(cur.join(" "));
      cur = [];
    } else cur.push(`${x(i)},${y(it.cumulative_rating)}`);
  });
  if (cur.length > 1) segments.push(cur.join(" "));

  const h = hover !== null ? items[hover] : null;
  const hx = hover !== null ? x(hover) : 0;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label="График совокупного рейтинга по периодам"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={L}
              x2={W - R}
              y1={y(t)}
              y2={y(t)}
              stroke="#E8EAF2"
              strokeDasharray={t === 0 ? undefined : "4 4"}
            />
            <text
              x={L - 10}
              y={y(t)}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize="12"
              fill="#6B7194"
              fontFamily="JetBrains Mono Variable, monospace"
            >
              {t}
            </text>
          </g>
        ))}
        {items.map((it, i) => (
          <text
            key={it.period.id}
            x={x(i)}
            y={H - 22}
            textAnchor="middle"
            fontSize="12"
            fill="#6B7194"
          >
            {shortLabel(it.period)}
          </text>
        ))}
        {segments.map((s, i) => (
          <polyline
            key={i}
            points={s}
            fill="none"
            stroke="#1F2A7A"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
        {items.map(
          (it, i) =>
            it.cumulative_rating !== null && (
              <g key={it.period.id}>
                <circle
                  cx={x(i)}
                  cy={y(it.cumulative_rating)}
                  r={hover === i ? 8 : 5.5}
                  fill="#fff"
                  stroke="#1F2A7A"
                  strokeWidth="3"
                />
                <circle
                  cx={x(i)}
                  cy={y(it.cumulative_rating)}
                  r="20"
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${it.period.name}: ${formatRating(it.cumulative_rating)}`}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                />
              </g>
            ),
        )}
      </svg>
      {h && h.cumulative_rating !== null && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-card border border-line bg-white px-3.5 py-2.5 shadow-pop"
          style={{
            left: `${(hx / W) * 100}%`,
            top: `${(y(h.cumulative_rating) / H) * 100}%`,
            marginTop: -14,
          }}
        >
          <p className="whitespace-nowrap text-[13px] font-semibold text-ink">
            {h.period.name}
          </p>
          <p className="mt-0.5 font-mono text-sm text-primary">
            {formatRating(h.cumulative_rating)}{" "}
            <span className="text-ink-faint">/ {RATING_MAX}</span>
          </p>
          {h.places.group.rank !== null && (
            <p className="mt-0.5 text-xs text-ink-soft">
              Место в группе: {h.places.group.rank} из {h.places.group.total}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function StudentDynamicsPage() {
  const studentId = useStudentId();
  const [items, setItems] = useState<HistoryItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!studentId) return;
    setError(null);
    setItems(null);
    try {
      const res = await api<{ data: { items: HistoryItem[] } }>(
        `/ratings/students/${studentId}/history`,
        { query: { limit: 12 } },
      );
      setItems(
        [...res.data.items].sort((a, b) =>
          a.period.start_date.localeCompare(b.period.start_date),
        ),
      );
    } catch (e) {
      setError(
        e instanceof ApiError ? e.message : "Не удалось загрузить динамику.",
      );
    }
  }, [studentId]);
  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const rated = (items ?? []).filter((i) => i.cumulative_rating !== null);
    const last = rated[rated.length - 1];
    const prev = rated[rated.length - 2];
    const best = rated.reduce<HistoryItem | null>(
      (b, i) => (!b || i.cumulative_rating! > b.cumulative_rating! ? i : b),
      null,
    );
    const delta =
      last && prev
        ? Math.round((last.cumulative_rating! - prev.cumulative_rating!) * 10) /
          10
        : null;
    return { rated, last, delta, best };
  }, [items]);

  if (!studentId) {
    return (
      <>
        <PageHeader title="Динамика рейтинга" />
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

  return (
    <>
      <PageHeader
        title="Динамика рейтинга"
        description="Изменение вашего совокупного рейтинга и мест по периодам"
      />

      {error && (
        <Card>
          <EmptyState
            icon={TrendingUp}
            title="Не удалось загрузить динамику"
            text={error}
            action={
              <Button variant="outline" onClick={load}>
                Повторить
              </Button>
            }
          />
        </Card>
      )}

      {!error && items === null && (
        <div className="space-y-5">
          <div className="grid gap-5 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-32 w-full rounded-card" />
            ))}
          </div>
          <Skeleton className="h-80 w-full rounded-card" />
        </div>
      )}

      {items && items.length === 0 && (
        <Card>
          <EmptyState
            icon={TrendingUp}
            title="Данных пока нет"
            text="История появится после первого периода, по которому будут выставлены оценки."
          />
        </Card>
      )}

      {items && items.length > 0 && (
        <>
          <div className="mb-6 grid gap-5 md:grid-cols-3">
            <Card className="p-5">
              <p className="text-sm text-ink-soft">Текущий рейтинг</p>
              <div className="mt-3 text-[32px] font-bold leading-none tracking-tight text-ink">
                {formatRating(stats.last?.cumulative_rating)}
                <span className="ml-1 text-base font-medium text-ink-soft">
                  / {RATING_MAX}
                </span>
              </div>
              <p className="mt-2 text-[13px] text-ink-soft">
                {stats.last
                  ? stats.last.period.name
                  : "Рейтинг ещё не рассчитан"}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-sm text-ink-soft">
                Изменение к прошлому периоду
              </p>
              <div className="mt-3 flex items-center gap-3">
                {stats.delta === null ? (
                  <span className="text-[32px] font-bold leading-none text-ink-faint">
                    —
                  </span>
                ) : (
                  <>
                    <span
                      className={`text-[32px] font-bold leading-none tracking-tight ${stats.delta >= 0 ? "text-success-fg" : "text-danger"}`}
                    >
                      {stats.delta > 0 ? "+" : ""}
                      {stats.delta.toFixed(1)}
                    </span>
                    {stats.delta >= 0 ? (
                      <TrendingUp className="h-6 w-6 text-success-fg" />
                    ) : (
                      <TrendingDown className="h-6 w-6 text-danger" />
                    )}
                  </>
                )}
              </div>
              <p className="mt-2 text-[13px] text-ink-soft">
                {stats.delta === null
                  ? "Нужно минимум два периода с рейтингом"
                  : "баллов рейтинга"}
              </p>
            </Card>
            <Card className="p-5">
              <p className="flex items-center gap-2 text-sm text-ink-soft">
                <Trophy className="h-4 w-4 text-primary" />
                Лучший период
              </p>
              <div className="mt-3 text-[32px] font-bold leading-none tracking-tight text-ink">
                {formatRating(stats.best?.cumulative_rating)}
                <span className="ml-1 text-base font-medium text-ink-soft">
                  / {RATING_MAX}
                </span>
              </div>
              <p className="mt-2 text-[13px] text-ink-soft">
                {stats.best ? stats.best.period.name : "—"}
              </p>
            </Card>
          </div>

          <Card className="mb-6 p-6">
            <h2 className="text-lg font-bold text-ink">
              Совокупный рейтинг по периодам
            </h2>
            <p className="mb-4 mt-0.5 text-sm text-ink-soft">
              Шкала от 0 до {RATING_MAX} баллов. Наведите на точку, чтобы
              увидеть детали.
            </p>
            {stats.rated.length === 0 ? (
              <p className="py-12 text-center text-sm text-ink-soft">
                Рейтинг ещё не рассчитан ни по одному периоду.
              </p>
            ) : (
              <LineChart items={items} />
            )}
          </Card>

          <h2 className="mb-3 text-lg font-bold text-ink">
            История по периодам
          </h2>
          <DataTable<HistoryItem>
            rows={[...items].reverse()}
            rowKey={(i) => i.period.id}
            columns={[
              {
                key: "period",
                header: "Период",
                render: (i) => (
                  <div>
                    <div className="font-semibold text-ink">
                      {i.period.name}
                    </div>
                    <div className="text-[13px] text-ink-soft">
                      {shortLabel(i.period)}
                    </div>
                  </div>
                ),
              },
              {
                key: "rating",
                header: "Совокупный рейтинг",
                render: (i) =>
                  i.cumulative_rating === null ? (
                    <span className="text-ink-faint">—</span>
                  ) : (
                    <span className="font-mono text-sm font-semibold text-ink">
                      {formatRating(i.cumulative_rating)}
                      <span className="font-normal text-ink-faint">
                        {" "}
                        / {RATING_MAX}
                      </span>
                    </span>
                  ),
              },
              {
                key: "group",
                header: "В группе",
                render: (i) => (
                  <span className="font-mono text-[13px]">
                    {placeText(i.places.group)}
                  </span>
                ),
              },
              {
                key: "course",
                header: "На курсе",
                render: (i) => (
                  <span className="font-mono text-[13px]">
                    {placeText(i.places.course)}
                  </span>
                ),
              },
              {
                key: "faculty",
                header: "На факультете",
                render: (i) => (
                  <span className="font-mono text-[13px]">
                    {placeText(i.places.faculty)}
                  </span>
                ),
              },
              {
                key: "disc",
                header: "Дисциплин",
                render: (i) => (
                  <span className="font-mono text-[13px]">
                    {i.disciplines_count}
                  </span>
                ),
              },
              {
                key: "status",
                header: "Статус",
                render: (i) =>
                  i.cumulative_rating === null ? (
                    <Badge tone="neutral">Нет оценок</Badge>
                  ) : i.is_admitted_anywhere ? (
                    <Badge tone="success" dot>
                      Допущен
                    </Badge>
                  ) : (
                    <Badge tone="danger" dot>
                      Не допущен
                    </Badge>
                  ),
              },
            ]}
          />
        </>
      )}
    </>
  );
}
