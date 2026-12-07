"use client";
import {
  CalendarCheck,
  CalendarDays,
  History,
  Lock,
  LockOpen,
  Pencil,
  Plus,
  Search,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PeriodFormModal } from "@/components/periods/PeriodFormModal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable, Toolbar, type Column } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Overlay";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/Toast";
import { Tooltip } from "@/components/ui/Tooltip";
import { ApiError, api } from "@/lib/api";
import type { Paginated, Period } from "@/lib/types";

const fmt = (iso: string) => iso.slice(0, 10).split("-").reverse().join(".");
const courseLabel = (c: number[]) =>
  c.length === 6 ? "Все курсы" : `${[...c].sort().join(", ")} курс`;

/** dean — полное управление своими периодами; admin — просмотр всех периодов */
export function PeriodsView({ mode }: { mode: "dean" | "admin" }) {
  const toast = useToast();
  const isDean = mode === "dean";

  const [rows, setRows] = useState<Period[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [course, setCourse] = useState("");
  const [faculty, setFaculty] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Period | null>(null);
  const [closing, setClosing] = useState<Period | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await api<Paginated<Period>>("/periods", {
        query: { per_page: 100 },
      });
      setRows(res.data);
    } catch (e) {
      setError(
        e instanceof ApiError ? e.message : "Не удалось загрузить периоды.",
      );
      setRows([]);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const faculties = useMemo(() => {
    const map = new Map<number, string>();
    rows?.forEach(
      (p) => p.faculty && map.set(p.faculty.id, p.faculty.short_name),
    );
    return [...map.entries()];
  }, [rows]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (rows ?? [])
      .filter((p) => !q || p.name.toLowerCase().includes(q))
      .filter((p) => !course || p.courses.includes(Number(course)))
      .filter((p) => !faculty || String(p.faculty_id) === faculty)
      .sort((a, b) => b.start_date.localeCompare(a.start_date));
  }, [rows, search, course, faculty]);

  const openedCount = rows?.filter((p) => p.status === "open").length ?? 0;

  const openPeriod = async (p: Period) => {
    try {
      await api(`/periods/${p.id}/open`, { method: "POST" });
      toast({ type: "success", title: "Период открыт", text: p.name });
      load();
    } catch (e) {
      toast({
        type: "error",
        title: "Не удалось открыть период",
        text: e instanceof ApiError ? e.message : undefined,
      });
    }
  };

  const closePeriod = async () => {
    if (!closing) return;
    setBusy(true);
    setProblems([]);
    try {
      await api(`/periods/${closing.id}/close`, { method: "POST" });
      toast({ type: "success", title: "Период закрыт", text: closing.name });
      setClosing(null);
      load();
    } catch (e) {
      if (e instanceof ApiError && e.status === 422)
        setProblems(e.errors?.modules ?? [e.message]);
      else
        toast({
          type: "error",
          title: "Не удалось закрыть период",
          text: e instanceof ApiError ? e.message : undefined,
        });
    } finally {
      setBusy(false);
    }
  };

  const iconBtn =
    "grid h-9 w-9 place-items-center rounded-lg text-ink-soft transition-colors";

  const columns: Column<Period>[] = [
    {
      key: "name",
      header: "Название периода",
      render: (p) => (
        <div className="flex items-center gap-3">
          <span
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${p.status === "open" ? "bg-primary-soft text-primary" : "bg-neutral-bg text-neutral-fg"}`}
          >
            {p.status === "open" ? (
              <CalendarCheck className="h-5 w-5" />
            ) : (
              <History className="h-5 w-5" />
            )}
          </span>
          <div className="min-w-0">
            <div className="font-semibold text-ink">{p.name}</div>
            <div className="text-[13px] text-ink-soft">
              {p.semester}-й семестр · {p.academic_year}/{p.academic_year + 1}{" "}
              уч. год
            </div>
          </div>
        </div>
      ),
    },
    ...(!isDean
      ? [
          {
            key: "faculty",
            header: "Факультет",
            render: (p: Period) => (
              <Badge tone="neutral">{p.faculty?.short_name ?? "—"}</Badge>
            ),
          },
        ]
      : []),
    {
      key: "courses",
      header: "Курс",
      render: (p) => (
        <Badge tone={p.courses.length === 6 ? "neutral" : "role"}>
          {courseLabel(p.courses)}
        </Badge>
      ),
    },
    {
      key: "start_date",
      header: "Дата начала",
      render: (p) => (
        <span className="font-mono text-[13px]">{fmt(p.start_date)}</span>
      ),
    },
    {
      key: "end_date",
      header: "Дата окончания",
      render: (p) => (
        <span className="font-mono text-[13px]">{fmt(p.end_date)}</span>
      ),
    },
    {
      key: "status",
      header: "Статус",
      render: (p) =>
        p.status === "open" ? (
          <Badge tone="success" dot>
            Открыт
          </Badge>
        ) : (
          <Badge tone="neutral" dot>
            Закрыт
          </Badge>
        ),
    },
    ...(isDean
      ? [
          {
            key: "actions",
            header: "Действия",
            align: "right" as const,
            render: (p: Period) => (
              <div className="flex justify-end gap-1">
                {p.status === "closed" ? (
                  <>
                    <Tooltip text="Редактировать">
                      <button
                        aria-label="Редактировать"
                        onClick={() => {
                          setEditing(p);
                          setFormOpen(true);
                        }}
                        className={`${iconBtn} hover:bg-primary-soft hover:text-primary`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </Tooltip>
                    <Tooltip text="Открыть период">
                      <button
                        aria-label="Открыть период"
                        onClick={() => openPeriod(p)}
                        className={`${iconBtn} text-success-fg hover:bg-success-bg`}
                      >
                        <LockOpen className="h-4 w-4" />
                      </button>
                    </Tooltip>
                  </>
                ) : (
                  <Tooltip text="Закрыть период">
                    <button
                      aria-label="Закрыть период"
                      onClick={() => {
                        setProblems([]);
                        setClosing(p);
                      }}
                      className={`${iconBtn} hover:bg-danger-bg hover:text-danger`}
                    >
                      <Lock className="h-4 w-4" />
                    </button>
                  </Tooltip>
                )}
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <>
      <PageHeader
        title={isDean ? "Периоды рейтинга" : "Периоды"}
        description={
          isDean
            ? "Создание периодов, выбор курсов и открытие или закрытие рейтинга по факультету"
            : "Периоды рейтинга по всем факультетам"
        }
        aside={
          rows && (
            <>
              <div className="rounded-card border border-line bg-white px-4 py-2.5 text-sm text-ink-soft shadow-card">
                <span className="mr-2 inline-block h-2 w-2 rounded-full bg-success-fg" />
                Активных периодов:{" "}
                <b className="ml-1 text-ink">{openedCount}</b>
              </div>
              <div className="rounded-card border border-line bg-white px-4 py-2.5 text-sm text-ink-soft shadow-card">
                Всего периодов: <b className="ml-1 text-ink">{rows.length}</b>
              </div>
            </>
          )
        }
      />

      <Toolbar
        left={
          <>
            <div className="w-full sm:w-80">
              <Input
                icon={Search}
                placeholder="Поиск по названию периода..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Поиск"
              />
            </div>
            {!isDean && (
              <div className="w-full sm:w-52">
                <Select
                  value={faculty}
                  onChange={(e) => setFaculty(e.target.value)}
                  aria-label="Фильтр по факультету"
                >
                  <option value="">Все факультеты</option>
                  {faculties.map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </Select>
              </div>
            )}
            <div className="w-full sm:w-44">
              <Select
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                aria-label="Фильтр по курсу"
              >
                <option value="">Все курсы</option>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} курс
                  </option>
                ))}
              </Select>
            </div>
          </>
        }
        right={
          isDean ? (
            <Button
              icon={Plus}
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              Создать период
            </Button>
          ) : undefined
        }
      />

      <DataTable<Period>
        rows={visible}
        rowKey={(p) => p.id}
        columns={columns}
        loading={rows === null}
        empty={
          <Card className="border-0 shadow-none">
            {error ? (
              <EmptyState
                icon={CalendarDays}
                title="Не удалось загрузить периоды"
                text={error}
                action={
                  <Button variant="outline" onClick={load}>
                    Повторить
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={CalendarDays}
                title="Периоды не найдены"
                text={
                  isDean
                    ? "Создайте первый период или измените условия поиска."
                    : "Измените условия поиска."
                }
              />
            )}
          </Card>
        }
        footer={{
          page: 1,
          lastPage: 1,
          total: rows?.length ?? 0,
          shown: visible.length,
          noun: "периодов",
          onPage: () => {},
        }}
      />

      {isDean && (
        <>
          <PeriodFormModal
            open={formOpen}
            onClose={() => setFormOpen(false)}
            editing={editing}
            onSaved={(created) => {
              setFormOpen(false);
              toast({
                type: "success",
                title: created ? "Период создан" : "Изменения сохранены",
              });
              load();
            }}
          />
          <Modal
            open={!!closing}
            onClose={() => {
              setClosing(null);
              setProblems([]);
            }}
            title="Закрыть период?"
            width={480}
            footer={
              <>
                <Button
                  variant="outline"
                  onClick={() => {
                    setClosing(null);
                    setProblems([]);
                  }}
                >
                  Отмена
                </Button>
                <Button variant="danger" loading={busy} onClick={closePeriod}>
                  Закрыть период
                </Button>
              </>
            }
          >
            <p className="text-sm leading-relaxed text-ink-soft">
              После закрытия периода <b className="text-ink">{closing?.name}</b>{" "}
              оценки и комментарии в нём нельзя будет изменять. Перед закрытием
              система проверит, что в каждой дисциплине от 2 до 4 модулей.
            </p>
            {problems.length > 0 && (
              <div
                role="alert"
                className="mt-4 rounded-ctl border border-[#F7C6CE] bg-danger-bg px-4 py-3 text-sm text-danger-fg"
              >
                <p className="font-semibold">Период нельзя закрыть:</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">
                  {problems.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            )}
          </Modal>
        </>
      )}
    </>
  );
}
