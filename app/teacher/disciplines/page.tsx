"use client";
import { BookOpen, CalendarDays, Layers, Search, Users } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { ApiError, api } from "@/lib/api";
import type { Assignment } from "@/lib/grades";
import type { Paginated } from "@/lib/types";

export default function TeacherDisciplinesPage() {
  const [items, setItems] = useState<Assignment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("");

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await api<Paginated<Assignment>>("/teacher-assignments", {
        query: { per_page: 100 },
      });
      setItems(res.data);
    } catch (e) {
      setItems([]);
      setError(
        e instanceof ApiError ? e.message : "Не удалось загрузить дисциплины.",
      );
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const periods = useMemo(() => {
    const map = new Map<number, string>();
    items?.forEach((a) => map.set(a.period.id, a.period.name));
    return [...map.entries()];
  }, [items]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (items ?? [])
      .filter((a) => !period || String(a.period_id) === period)
      .filter(
        (a) =>
          !q ||
          `${a.curriculum.discipline.name} ${a.curriculum.discipline.code} ${a.curriculum.group.name}`
            .toLowerCase()
            .includes(q),
      )
      .sort((a, b) =>
        a.period.status === b.period.status
          ? a.curriculum.discipline.name.localeCompare(
              b.curriculum.discipline.name,
            )
          : a.period.status === "open"
            ? -1
            : 1,
      );
  }, [items, search, period]);

  return (
    <>
      <PageHeader
        title="Мои дисциплины"
        description="Закреплённые за вами дисциплины и группы. Выберите дисциплину, чтобы внести оценки"
      />

      <Card className="mb-6 flex flex-wrap items-center gap-3 p-4">
        <div className="w-full sm:w-80">
          <Input
            icon={Search}
            placeholder="Поиск по дисциплине или группе..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Поиск"
          />
        </div>
        <div className="w-full sm:w-72">
          <Select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            aria-label="Фильтр по периоду"
          >
            <option value="">Все периоды</option>
            {periods.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {items === null && (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-60 w-full rounded-card" />
          ))}
        </div>
      )}

      {items !== null && visible.length === 0 && (
        <Card>
          {error ? (
            <EmptyState
              icon={BookOpen}
              title="Не удалось загрузить дисциплины"
              text={error}
              action={
                <Button variant="outline" onClick={load}>
                  Повторить
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={BookOpen}
              title={
                items.length
                  ? "Дисциплины не найдены"
                  : "Дисциплины не закреплены"
              }
              text={
                items.length
                  ? "Измените условия поиска."
                  : "Привязку преподавателя к дисциплине выполняет администратор в разделе «Учебные планы»."
              }
            />
          )}
        </Card>
      )}

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((a) => {
          const open = a.period.status === "open";
          const { discipline, group } = a.curriculum;
          return (
            <Card key={a.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <Badge tone="role">
                  <span className="font-mono">{discipline.code}</span>
                </Badge>
                {open ? (
                  <Badge tone="success" dot>
                    Период открыт
                  </Badge>
                ) : (
                  <Badge tone="neutral" dot>
                    Период закрыт
                  </Badge>
                )}
              </div>
              <h2 className="mt-4 text-lg font-bold leading-snug text-ink">
                {discipline.name}
              </h2>
              {discipline.department && (
                <p className="mt-0.5 text-[13px] text-ink-soft">
                  Кафедра {discipline.department.short_name}
                </p>
              )}

              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-ink-soft">Группа</dt>
                  <dd className="font-mono font-semibold text-ink">
                    {group.name}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-ink-soft">Курс / семестр</dt>
                  <dd className="text-ink">
                    {a.curriculum.course_number} курс ·{" "}
                    {a.curriculum.semester_number} сем.
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-soft">Период</dt>
                  <dd className="truncate text-right text-ink">
                    {a.period.name}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex gap-4 border-t border-line pt-4 text-[13px] text-ink-soft">
                {group.students_count !== undefined && (
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-4 w-4" />
                    {group.students_count} студентов
                  </span>
                )}
                {a.curriculum.modules_count !== undefined && (
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="h-4 w-4" />
                    {a.curriculum.modules_count} модуля
                  </span>
                )}
                {group.students_count === undefined &&
                  a.curriculum.modules_count === undefined && (
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-4 w-4" />
                      {a.period.academic_year}/{a.period.academic_year + 1}
                    </span>
                  )}
              </div>

              <Link
                href={`/teacher/disciplines/${a.id}/grades`}
                className={`mt-5 inline-flex h-10 items-center justify-center rounded-ctl text-sm font-semibold transition-colors ${open ? "bg-primary text-white shadow-card hover:bg-primary-hover" : "border border-line bg-white text-ink shadow-card hover:bg-app"}`}
              >
                {open ? "Внести оценки" : "Посмотреть оценки"}
              </Link>
            </Card>
          );
        })}
      </div>
    </>
  );
}
