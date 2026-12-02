"use client";
import {
  ArrowRight,
  BookOpen,
  Medal,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { RatingBar } from "@/components/ui/RatingBar";
import { ProgressBar, Skeleton } from "@/components/ui/Skeleton";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatRating, RATING_MAX, ratingPercent } from "@/lib/format";
import {
  safePlaces,
  useStudentId,
  type StudentCard,
  type StudentDiscipline,
} from "@/lib/student";
import type { Paginated, Period } from "@/lib/types";

const placeText = (p: { rank: number | null | undefined; total: number }) =>
  p?.rank === null ? "—" : `${p?.rank} из ${p?.total}`;

export default function StudentDisciplinesPage() {
  const { user } = useAuth();
  const studentId = useStudentId();

  const [periods, setPeriods] = useState<Period[]>([]);
  const [periodId, setPeriodId] = useState("");
  const [card, setCard] = useState<StudentCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Список периодов (если недоступен — просто без переключателя)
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
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ data: StudentCard }>(
        `/ratings/students/${studentId}`,
        { query: { period_id: periodId } },
      );
      setCard({
        ...res.data,
        places: safePlaces(res.data.places),
        disciplines: res.data.disciplines ?? [],
      });
    } catch (e) {
      setCard(null);
      setError(
        e instanceof ApiError ? e.message : "Не удалось загрузить рейтинг.",
      );
    } finally {
      setLoading(false);
    }
  }, [studentId, periodId]);
  useEffect(() => {
    load();
  }, [load]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (card?.disciplines ?? []).filter(
      (d) =>
        !q ||
        `${d.discipline_name} ${d.discipline_code} ${d.teacher_full_name ?? ""}`
          .toLowerCase()
          .includes(q),
    );
  }, [card, search]);

  if (!studentId) {
    return (
      <>
        <PageHeader title="Дисциплины" />
        <Card>
          <EmptyState
            icon={BookOpen}
            title="Профиль студента не найден"
            text="Обратитесь к администратору: к вашей учётной записи не привязан студент."
          />
        </Card>
      </>
    );
  }

  const total = card?.disciplines.length ?? 0;
  const notAdmitted =
    card?.disciplines.filter((d) => !d.is_admitted && d.final_rating !== null)
      .length ?? 0;
  const profileGroup =
    user?.profile?.type === "student" ? user.profile.group?.name : undefined;
  const groupName = card?.student?.group?.name ?? profileGroup;
  const selected = periodId || (card ? String(card.period.id) : "");

  const columns: Column<StudentDiscipline>[] = [
    {
      key: "name",
      header: "Название дисциплины",
      render: (d) => (
        <div>
          <div className="font-semibold text-ink">{d.discipline_name}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[13px] text-ink-soft">
            <span className="font-mono">{d.discipline_code}</span>
            {d.course_number && d.semester_number && (
              <span>
                · {d.course_number} курс · {d.semester_number} сем.
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "teacher",
      header: "Преподаватель",
      render: (d) =>
        d.teacher_full_name ?? <span className="text-ink-faint">—</span>,
    },
    {
      key: "rating",
      header: "Итоговый рейтинг",
      render: (d) => (
        <RatingBar value={d.final_rating} admitted={d.is_admitted} />
      ),
    },
    {
      key: "admitted",
      header: "Допуск",
      render: (d) =>
        d.final_rating === null ? (
          <Badge tone="neutral">Нет оценок</Badge>
        ) : d.is_admitted ? (
          <Badge tone="success" dot>
            Допущен
          </Badge>
        ) : (
          <Badge tone="danger" dot>
            Не допущен
          </Badge>
        ),
    },
    {
      key: "action",
      header: "Действие",
      align: "right",
      render: (d) => (
        <Link
          href={`/student/disciplines/${d.curriculum_id}?period=${card?.period.id ?? ""}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          Детализация
          <ArrowRight className="h-4 w-4" />
        </Link>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Текущий семестр"
        description="Ваш рейтинг по дисциплинам выбранного периода"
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
        <Card className="mb-6">
          <EmptyState
            icon={BookOpen}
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

      {!error && (
        <>
          <div className="mb-6 grid gap-5 lg:grid-cols-3">
            {loading && !card ? (
              [0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-52 w-full rounded-card" />
              ))
            ) : (
              <>
                <Card className="p-6">
                  <div className="flex items-center gap-2 text-sm text-ink-soft">
                    <Medal className="h-4 w-4 text-primary" />
                    Совокупный рейтинг
                  </div>
                  <div className="mt-4 text-[40px] font-bold leading-none tracking-tight text-ink">
                    {formatRating(card?.cumulative_rating)}
                    <span className="ml-1.5 text-lg font-medium text-ink-soft">
                      / {RATING_MAX}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-ink-soft">
                    {card?.cumulative_rating == null
                      ? "Рейтинг ещё не рассчитан"
                      : "за выбранный период"}
                  </p>
                  <ProgressBar
                    value={ratingPercent(card?.cumulative_rating)}
                    className="mt-5"
                  />
                </Card>

                <Card className="p-6">
                  <div className="flex items-center justify-between gap-3 text-sm text-ink-soft">
                    <span className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-primary" />
                      Место в группе
                    </span>
                    {groupName && (
                      <Badge tone="role">
                        <span className="font-mono">{groupName}</span>
                      </Badge>
                    )}
                  </div>
                  <div className="mt-4 text-[40px] font-bold leading-none tracking-tight text-ink">
                    {card?.places?.group?.rank ?? "—"}
                    {card?.places?.group?.rank != null && (
                      <span className="ml-1.5 text-lg font-medium text-ink-soft">
                        из {card.places.group.total}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-ink-soft">
                    {card?.places?.group?.rank == null
                      ? "Рейтинга пока нет"
                      : "место по успеваемости"}
                  </p>
                  {card && (
                    <p className="mt-5 text-[13px] text-ink-soft">
                      На курсе:{" "}
                      <b className="text-ink">
                        {placeText(card.places.course)}
                      </b>{" "}
                      · На факультете:{" "}
                      <b className="text-ink">
                        {placeText(card.places.faculty)}
                      </b>
                    </p>
                  )}
                </Card>

                <Card className="p-6">
                  <div className="flex items-center gap-2 text-sm text-ink-soft">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Статус допуска
                  </div>
                  <div className="mt-4">
                    {total === 0 ? (
                      <Badge tone="neutral">Нет дисциплин</Badge>
                    ) : notAdmitted === 0 ? (
                      <Badge tone="success" dot>
                        Допущен
                      </Badge>
                    ) : (
                      <Badge tone="danger" dot>
                        Не допущен
                      </Badge>
                    )}
                  </div>
                  <p className="mt-3 text-xl font-bold leading-snug text-ink">
                    {total === 0
                      ? "Дисциплин нет"
                      : notAdmitted === 0
                        ? "Допуск к аттестации открыт"
                        : `Нет допуска по дисциплинам: ${notAdmitted}`}
                  </p>
                  <p className="mt-2 text-sm text-ink-soft">
                    Допуск закрывается, если рейтинг хотя бы одного модуля равен
                    0.
                  </p>
                </Card>
              </>
            )}
          </div>

          <Card className="mb-5 p-4">
            <div className="w-full sm:w-96">
              <Input
                icon={Search}
                placeholder="Поиск дисциплины или преподавателя..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Поиск"
              />
            </div>
          </Card>

          <DataTable<StudentDiscipline>
            rows={rows}
            rowKey={(d) => d.curriculum_id}
            columns={columns}
            loading={loading && !card}
            empty={
              <EmptyState
                icon={BookOpen}
                title={total ? "Дисциплины не найдены" : "Дисциплин пока нет"}
                text={
                  total
                    ? "Измените условия поиска."
                    : "В выбранном периоде для вашей группы нет дисциплин."
                }
              />
            }
            footer={
              card && {
                page: 1,
                lastPage: 1,
                total,
                shown: rows.length,
                noun: "дисциплин",
                onPage: () => {},
              }
            }
          />
        </>
      )}
    </>
  );
}
