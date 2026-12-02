"use client";
import { ArrowLeft, BookOpen, MessageSquare } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { ModulesRadar } from "@/components/student/ModulesRadar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { RatingBar } from "@/components/ui/RatingBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { ApiError, api } from "@/lib/api";
import { formatDate, formatRating, RATING_MAX } from "@/lib/format";
import { useStudentId, type DisciplineDetail } from "@/lib/student";

function Detail() {
  const { id } = useParams<{ id: string }>();
  const period = useSearchParams().get("period");
  const studentId = useStudentId();

  const [data, setData] = useState<DisciplineDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!studentId) return;
    setError(null);
    try {
      const res = await api<{ data: DisciplineDetail }>(
        `/ratings/students/${studentId}/disciplines/${id}`,
        { query: { period_id: period } },
      );
      setData(res.data);
    } catch (e) {
      setError(
        e instanceof ApiError ? e.message : "Не удалось загрузить данные.",
      );
    }
  }, [studentId, id, period]);
  useEffect(() => {
    load();
  }, [load]);

  const back = (
    <Link
      href="/student/disciplines"
      className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-primary"
    >
      <ArrowLeft className="h-4 w-4" />
      Дисциплины
    </Link>
  );

  if (error)
    return (
      <>
        {back}
        <Card>
          <EmptyState
            icon={BookOpen}
            title="Не удалось загрузить дисциплину"
            text={error}
            action={
              <Button variant="outline" onClick={load}>
                Повторить
              </Button>
            }
          />
        </Card>
      </>
    );
  if (!data)
    return (
      <>
        {back}
        <div className="space-y-4">
          <Skeleton className="h-12 w-1/2" />
          <Skeleton className="h-64 w-full rounded-card" />
          <Skeleton className="h-64 w-full rounded-card" />
        </div>
      </>
    );

  const modules = [...data.modules].sort(
    (a, b) => a.order_number - b.order_number,
  );
  const { discipline } = data.curriculum;

  return (
    <>
      {back}
      <PageHeader
        title={discipline.name}
        description={`${data.teacher?.full_name ?? "Преподаватель не назначен"} · ${data.curriculum.course_number} курс · ${data.curriculum.semester_number} семестр · ${data.period.name}`}
        aside={
          data.final_rating === null ? (
            <Badge tone="neutral">Нет оценок</Badge>
          ) : data.is_admitted ? (
            <Badge tone="success" dot>
              Допущен
            </Badge>
          ) : (
            <Badge tone="danger" dot>
              Не допущен
            </Badge>
          )
        }
      />

      <div className="mb-8 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <Card className="p-6">
          <p className="text-sm text-ink-soft">
            Итоговый рейтинг по дисциплине
          </p>
          <div className="mt-3 text-[40px] font-bold leading-none tracking-tight text-ink">
            {formatRating(data.final_rating)}
            <span className="ml-1.5 text-lg font-medium text-ink-soft">
              / {RATING_MAX}
            </span>
          </div>
          <div className="mt-6 space-y-4">
            {modules.map((m) => (
              <div key={m.module_id}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium text-ink">{m.name}</span>
                  {m.weight_value !== null && (
                    <span className="font-mono text-[13px] text-ink-soft">
                      вес {Math.round(m.weight_value * 100)}%
                    </span>
                  )}
                </div>
                <RatingBar value={m.module_rating} width="w-full" />
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col justify-center p-6">
          <p className="text-sm text-ink-soft">Рейтинги модулей</p>
          {modules.length >= 3 ? (
            <ModulesRadar
              items={modules.map((m) => ({
                name: m.name,
                value: m.module_rating,
              }))}
            />
          ) : (
            <p className="py-10 text-center text-sm text-ink-soft">
              Диаграмма строится для дисциплин с тремя и более модулями.
            </p>
          )}
        </Card>
      </div>

      <div className="space-y-6">
        {modules.map((m) => (
          <Card key={m.module_id} className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-[#FAFBFD] px-5 py-4">
              <div className="flex items-center gap-3">
                <Badge tone="role">
                  <span className="font-mono">{m.order_number}</span>
                </Badge>
                <h2 className="text-base font-bold text-ink">{m.name}</h2>
              </div>
              <div className="flex items-center gap-3 text-sm text-ink-soft">
                Рейтинг модуля:{" "}
                <RatingBar value={m.module_rating} width="w-36" />
              </div>
            </div>

            {m.works.length === 0 ? (
              <p className="px-5 py-6 text-sm text-ink-soft">
                Для модуля не заданы виды работ.
              </p>
            ) : (
              <div className="divide-y divide-line">
                {m.works.map((w) => (
                  <div key={w.work_type.id} className="px-5 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="font-semibold text-ink">
                          {w.work_type.name}
                        </div>
                        <div className="mt-0.5 text-[13px] text-ink-soft">
                          Вес {Math.round(w.weight_value * 100)}%
                          {w.deadline_date && (
                            <>
                              {" "}
                              · срок сдачи{" "}
                              <span className="font-mono">
                                {formatDate(w.deadline_date)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      {w.grade ? (
                        <div className="flex flex-wrap items-center gap-3">
                          {w.grade.weeks_late > 0 && (
                            <Badge tone="warning">
                              Просрочка: {w.grade.weeks_late} нед.
                            </Badge>
                          )}
                          <span className="font-mono text-[13px] text-ink-soft">
                            {formatDate(w.grade.date_assigned)}
                          </span>
                          <span className="grid h-10 min-w-14 place-items-center rounded-ctl bg-primary-soft px-3 font-mono text-lg font-bold text-primary">
                            {w.grade.value}
                            <span className="text-xs font-medium text-ink-soft">
                              /10
                            </span>
                          </span>
                        </div>
                      ) : (
                        <Badge tone="neutral">Оценка не выставлена</Badge>
                      )}
                    </div>

                    {w.grade && w.grade.comments?.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {w.grade.comments.map((c) => (
                          <div
                            key={c.id}
                            className="flex gap-3 rounded-ctl bg-app p-3.5"
                          >
                            <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                            <div className="min-w-0">
                              <p className="text-[13px] font-semibold text-ink">
                                {c.teacher?.full_name ?? "Преподаватель"}{" "}
                                <span className="ml-1 font-mono font-normal text-ink-soft">
                                  {formatDate(c.created_at)}
                                </span>
                              </p>
                              <p className="mt-1 whitespace-pre-wrap text-sm text-ink">
                                {c.comment_text}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Detail />
    </Suspense>
  );
}
