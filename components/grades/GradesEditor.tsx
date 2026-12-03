"use client";
import {
  ArrowLeft,
  ClipboardList,
  MessageSquare,
  Save,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { GradeCommentsDrawer } from "@/components/grades/GradeCommentsDrawer";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField, Input, Select } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/ui/Overlay";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { Tooltip } from "@/components/ui/Tooltip";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import {
  clampDate,
  todayIso,
  validateGrade,
  type Assignment,
  type BulkResult,
  type GradeItem,
  type ModuleItem,
  type StudentItem,
  type WorkWeight,
} from "@/lib/grades";
import type { Paginated } from "@/lib/types";

interface Row {
  studentId: number;
  gradeId: number | null;
  value: string;
  weeks: string;
  origValue: string;
  origWeeks: string;
  date: string | null;
  commentsCount: number;
  error?: string;
}
type Failed = Map<number, { value: string; weeks: string; error: string }>;

const isDirty = (r: Row) =>
  r.gradeId
    ? r.value !== r.origValue || r.weeks !== r.origWeeks
    : r.value.trim() !== "";

function buildRows(
  students: StudentItem[],
  grades: GradeItem[],
  failed: Failed,
): Row[] {
  const byStudent = new Map(grades.map((g) => [g.student_id, g]));
  return students.map((s) => {
    const g = byStudent.get(s.id);
    const value = g ? String(g.value) : "";
    const weeks = g ? String(g.weeks_late) : "0";
    const row: Row = {
      studentId: s.id,
      gradeId: g?.id ?? null,
      value,
      weeks,
      origValue: value,
      origWeeks: weeks,
      date: g?.date_assigned ?? null,
      commentsCount: g?.comments_count ?? 0,
    };
    const f = failed.get(s.id);
    return f ? { ...row, value: f.value, weeks: f.weeks, error: f.error } : row;
  });
}

const errMsg = (e: unknown) =>
  e instanceof ApiError
    ? (e.fieldError("value") ?? e.fieldError("student_id") ?? e.message)
    : "Не удалось сохранить.";

export function GradesEditor({ assignmentId }: { assignmentId: string }) {
  const toast = useToast();
  const { user } = useAuth();
  const teacherId =
    user?.profile?.type === "teacher" ? user.profile.teacher_id : null;

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [students, setStudents] = useState<StudentItem[] | null>(null);
  const [works, setWorks] = useState<WorkWeight[] | null>(null);
  const [moduleId, setModuleId] = useState("");
  const [workId, setWorkId] = useState("");
  const [date, setDate] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);

  const [saving, setSaving] = useState(false);
  const [recalc, setRecalc] = useState(false);
  const [pending, setPending] = useState<(() => void) | null>(null);
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [commentsFor, setCommentsFor] = useState<{
    gradeId: number;
    studentName: string;
  } | null>(null);

  const period = assignment?.period;
  const readOnly = period?.status !== "open";
  const studentName = useMemo(
    () => new Map((students ?? []).map((s) => [s.id, s])),
    [students],
  );

  // 1. Привязка (дисциплина, группа, период)
  useEffect(() => {
    let off = false;
    api<{ data: Assignment }>(`/teacher-assignments/${assignmentId}`)
      .then(({ data }) => {
        if (off) return;
        setAssignment(data);
        setDate(
          clampDate(
            todayIso(),
            data.period.start_date.slice(0, 10),
            data.period.end_date.slice(0, 10),
          ),
        );
      })
      .catch((e) => {
        if (!off)
          setLoadError(
            e instanceof ApiError
              ? e.message
              : "Не удалось загрузить дисциплину.",
          );
      });
    return () => {
      off = true;
    };
  }, [assignmentId]);

  // 2. Модули и студенты группы
  useEffect(() => {
    if (!assignment) return;
    let off = false;
    Promise.all([
      api<Paginated<ModuleItem>>("/modules", {
        query: { curriculum_id: assignment.curriculum_id, per_page: 100 },
      }),
      api<Paginated<StudentItem>>("/students", {
        query: {
          group_id: assignment.curriculum.group.id,
          status: "active",
          sort_by: "users.last_name",
          sort_dir: "asc",
          per_page: 100,
        },
      }),
    ])
      .then(([m, s]) => {
        if (off) return;
        const list = [...m.data].sort(
          (a, b) => a.order_number - b.order_number,
        );
        setModules(list);
        setStudents(s.data);
        setModuleId(list[0] ? String(list[0].id) : "");
      })
      .catch((e) => {
        if (!off) {
          setStudents([]);
          setLoadError(
            e instanceof ApiError ? e.message : "Не удалось загрузить данные.",
          );
        }
      });
    return () => {
      off = true;
    };
  }, [assignment]);

  // 3. Виды работ выбранного модуля (из весов)
  useEffect(() => {
    setWorks(null);
    setWorkId("");
    if (!assignment || !moduleId) return;
    let off = false;
    api<Paginated<WorkWeight>>("/weights", {
      query: {
        period_id: assignment.period_id,
        curriculum_id: assignment.curriculum_id,
        level: "work",
        module_id: moduleId,
        per_page: 100,
      },
    })
      .then((r) => {
        if (off) return;
        const list = [...r.data].sort((a, b) =>
          a.work_type.name.localeCompare(b.work_type.name),
        );
        setWorks(list);
        setWorkId(list[0] ? String(list[0].work_type_id) : "");
      })
      .catch(() => {
        if (!off) setWorks([]);
      });
    return () => {
      off = true;
    };
  }, [assignment, moduleId]);

  const fetchGrades = useCallback(async () => {
    const res = await api<Paginated<GradeItem>>("/grades", {
      query: {
        period_id: assignment!.period_id,
        curriculum_id: assignment!.curriculum_id,
        group_id: assignment!.curriculum.group.id,
        module_id: moduleId,
        work_type_id: workId,
        per_page: 500,
      },
    });
    return res.data;
  }, [assignment, moduleId, workId]);

  // 4. Уже выставленные оценки
  useEffect(() => {
    setRows(null);
    if (!assignment || !students || !moduleId || !workId) return;
    let off = false;
    fetchGrades()
      .then((g) => {
        if (!off) setRows(buildRows(students, g, new Map()));
      })
      .catch((e) => {
        if (off) return;
        setRows(buildRows(students, [], new Map()));
        toast({
          type: "error",
          title: "Не удалось загрузить оценки",
          text: e instanceof ApiError ? e.message : undefined,
        });
      });
    return () => {
      off = true;
    };
  }, [assignment, students, moduleId, workId, fetchGrades, toast]);

  const dirtyCount = rows?.filter(isDirty).length ?? 0;
  const filled = rows?.filter((r) => r.value.trim() !== "").length ?? 0;
  const currentWork = works?.find((w) => String(w.work_type_id) === workId);

  const guard = (fn: () => void) =>
    dirtyCount > 0 ? setPending(() => fn) : fn();

  const update = (studentId: number, patch: Partial<Row>) =>
    setRows(
      (rs) =>
        rs?.map((r) =>
          r.studentId === studentId ? { ...r, ...patch, error: undefined } : r,
        ) ?? rs,
    );

  const jump = (
    e: React.KeyboardEvent<HTMLInputElement>,
    field: "value" | "weeks",
    index: number,
  ) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const next = document.querySelector<HTMLInputElement>(
      `[data-cell="${field}-${index + 1}"]`,
    );
    next?.focus();
    next?.select();
  };

  async function save() {
    if (!assignment || !rows || !students) return;
    const dirty = rows.filter(isDirty);
    const invalid = new Map<number, string>();
    dirty.forEach((r) => {
      const e = validateGrade(r.value, r.weeks);
      if (e) invalid.set(r.studentId, e);
    });
    if (invalid.size) {
      setRows(
        rows.map((r) =>
          invalid.has(r.studentId)
            ? { ...r, error: invalid.get(r.studentId) }
            : r,
        ),
      );
      toast({
        type: "error",
        title: "Проверьте введённые значения",
        text: `Строк с ошибками: ${invalid.size}`,
      });
      return;
    }

    setSaving(true);
    const failed: Failed = new Map();
    const keep = (r: Row, error: string) =>
      failed.set(r.studentId, { value: r.value, weeks: r.weeks, error });
    let saved = 0;
    const fresh = dirty.filter((r) => !r.gradeId);
    const edits = dirty.filter((r) => r.gradeId);

    try {
      if (fresh.length) {
        try {
          const res = await api<BulkResult>("/grades/bulk", {
            method: "POST",
            body: {
              module_id: Number(moduleId),
              work_type_id: Number(workId),
              period_id: assignment.period_id,
              date_assigned: date,
              grades: fresh.map((r) => ({
                student_id: r.studentId,
                value: Number(r.value.trim()),
                weeks_late: Number(r.weeks.trim() || "0"),
              })),
            },
          });
          saved += res.saved;
          const errs = new Map(
            (res.errors ?? []).map((e) => [e.student_id, e.message]),
          );
          fresh.forEach((r) => {
            const m = errs.get(r.studentId);
            if (m) keep(r, m);
          });
        } catch (e) {
          const m = errMsg(e);
          fresh.forEach((r) => keep(r, m));
        }
      }
      const results = await Promise.allSettled(
        edits.map((r) =>
          api(`/grades/${r.gradeId}`, {
            method: "PATCH",
            body: {
              value: Number(r.value.trim()),
              weeks_late: Number(r.weeks.trim() || "0"),
            },
          }),
        ),
      );
      results.forEach((res, i) => {
        if (res.status === "fulfilled") saved++;
        else keep(edits[i], errMsg(res.reason));
      });

      setRows(buildRows(students, await fetchGrades(), failed));
    } catch (e) {
      toast({
        type: "error",
        title: "Оценки сохранены, но список не обновился",
        text: e instanceof ApiError ? e.message : undefined,
      });
    } finally {
      setSaving(false);
    }

    if (failed.size === 0) {
      toast({
        type: "success",
        title: `Сохранено: ${saved}`,
        text: "Рейтинг студентов пересчитывается.",
      });
    } else {
      toast({
        type: "error",
        title: `Сохранено: ${saved}, ошибок: ${failed.size}`,
        text: "Строки с ошибками отмечены в таблице.",
      });
    }
    if (saved > 0) {
      setRecalc(true);
      setTimeout(() => setRecalc(false), 2500);
    }
  }

  async function removeGrade() {
    if (!deleting?.gradeId) return;
    try {
      await api(`/grades/${deleting.gradeId}`, { method: "DELETE" });
      toast({ type: "success", title: "Оценка удалена" });
      const g = await fetchGrades();
      setRows((cur) => {
        const failed: Failed = new Map();
        cur
          ?.filter((r) => r.error && r.studentId !== deleting.studentId)
          .forEach((r) =>
            failed.set(r.studentId, {
              value: r.value,
              weeks: r.weeks,
              error: r.error!,
            }),
          );
        return buildRows(students ?? [], g, failed);
      });
    } catch (e) {
      toast({
        type: "error",
        title: "Не удалось удалить оценку",
        text: e instanceof ApiError ? e.message : undefined,
      });
    } finally {
      setDeleting(null);
    }
  }

  if (loadError && !assignment) {
    return (
      <Card>
        <EmptyState
          icon={ClipboardList}
          title="Не удалось открыть дисциплину"
          text={loadError}
          action={
            <Link
              href="/teacher/disciplines"
              className="inline-flex h-10 items-center rounded-ctl border border-line px-4 text-sm font-semibold text-ink hover:bg-app"
            >
              К списку дисциплин
            </Link>
          }
        />
      </Card>
    );
  }
  if (!assignment)
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-1/2" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );

  const { discipline, group } = assignment.curriculum;
  const cellInput = "h-10 text-center font-mono";

  return (
    <>
      <Link
        href="/teacher/disciplines"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Мои дисциплины
      </Link>

      <PageHeader
        title={discipline.name}
        description={`Группа ${group.name} · ${assignment.curriculum.course_number} курс · ${assignment.curriculum.semester_number} семестр · ${assignment.period.name}`}
        aside={
          <>
            {recalc && <Badge tone="warning">Пересчёт рейтинга…</Badge>}
            {readOnly ? (
              <Badge tone="neutral" dot>
                Период закрыт
              </Badge>
            ) : (
              <Badge tone="success" dot>
                Период открыт
              </Badge>
            )}
          </>
        }
      />

      {readOnly && (
        <div
          role="status"
          className="mb-5 rounded-ctl border border-line bg-neutral-bg px-4 py-3 text-sm text-neutral-fg"
        >
          Период закрыт: оценки и комментарии доступны только для просмотра.
        </div>
      )}

      <Card className="mb-6 p-5">
        <div className="grid gap-4 md:grid-cols-3">
          <FormField label="Модуль" htmlFor="g-module">
            <Select
              id="g-module"
              value={moduleId}
              onChange={(e) => guard(() => setModuleId(e.target.value))}
              disabled={!modules.length}
            >
              {!modules.length && <option value="">Нет модулей</option>}
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.order_number}. {m.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Вид работы" htmlFor="g-work">
            <Select
              id="g-work"
              value={workId}
              onChange={(e) => guard(() => setWorkId(e.target.value))}
              disabled={!works?.length}
            >
              {works === null && <option value="">Загрузка...</option>}
              {works?.length === 0 && <option value="">Нет видов работ</option>}
              {works?.map((w) => (
                <option key={w.id} value={w.work_type_id}>
                  {w.work_type.name} · вес {Math.round(w.weight_value * 100)}%
                </option>
              ))}
            </Select>
          </FormField>
          <FormField
            label="Дата выставления"
            htmlFor="g-date"
            hint="Применяется к новым оценкам"
          >
            <Input
              id="g-date"
              type="date"
              mono
              value={date}
              disabled={readOnly}
              min={period?.start_date.slice(0, 10)}
              max={period?.end_date.slice(0, 10)}
              onChange={(e) => setDate(e.target.value)}
            />
          </FormField>
        </div>
        {currentWork && (
          <p className="mt-3 text-[13px] text-ink-soft">
            Срок сдачи:{" "}
            <b className="font-mono text-ink">
              {formatDate(currentWork.deadline_date)}
            </b>
            {" · "}Если работа сдана позже, укажите количество недель просрочки.
          </p>
        )}
      </Card>

      {modules.length === 0 && students !== null ? (
        <Card>
          <EmptyState
            icon={ClipboardList}
            title="В учебном плане нет модулей"
            text="Обратитесь к администратору: модули добавляются в разделе «Учебные планы»."
          />
        </Card>
      ) : works?.length === 0 ? (
        <Card>
          <EmptyState
            icon={ClipboardList}
            title="Для модуля не заданы виды работ"
            text="Обратитесь к администратору: веса видов работ задаются в разделе «Весовые коэффициенты»."
          />
        </Card>
      ) : students?.length === 0 ? (
        <Card>
          <EmptyState
            icon={ClipboardList}
            title="В группе нет студентов"
            text="Студенты со статусом «Обучается» не найдены."
          />
        </Card>
      ) : (
        <DataTable<Row>
          rows={rows ?? []}
          rowKey={(r) => r.studentId}
          loading={rows === null}
          rowClassName={(r) => (r.error ? "bg-[#FFFAFA]" : undefined)}
          columns={[
            {
              key: "n",
              header: "№",
              className: "w-14",
              render: (r) => (
                <span className="font-mono text-[13px] text-ink-soft">
                  {(rows?.findIndex((x) => x.studentId === r.studentId) ?? 0) +
                    1}
                </span>
              ),
            },
            {
              key: "student",
              header: "Студент",
              render: (r) => (
                <div>
                  <div className="font-semibold text-ink">
                    {studentName.get(r.studentId)?.full_name}
                  </div>
                  {r.error && (
                    <div
                      role="alert"
                      className="mt-0.5 text-[13px] text-danger"
                    >
                      {r.error}
                    </div>
                  )}
                </div>
              ),
            },
            {
              key: "book",
              header: "Зачётка",
              render: (r) => (
                <span className="font-mono text-[13px]">
                  {studentName.get(r.studentId)?.record_book_number}
                </span>
              ),
            },
            {
              key: "value",
              header: "Оценка (0–10)",
              render: (r) => {
                const i =
                  rows?.findIndex((x) => x.studentId === r.studentId) ?? 0;
                return (
                  <div className="w-24">
                    <Input
                      data-cell={`value-${i}`}
                      inputMode="numeric"
                      className={cellInput}
                      value={r.value}
                      disabled={readOnly || saving}
                      invalid={!!r.error}
                      aria-label={`Оценка: ${studentName.get(r.studentId)?.full_name}`}
                      placeholder="—"
                      onChange={(e) =>
                        update(r.studentId, {
                          value: e.target.value.replace(/\D/g, "").slice(0, 2),
                        })
                      }
                      onKeyDown={(e) => jump(e, "value", i)}
                    />
                  </div>
                );
              },
            },
            {
              key: "weeks",
              header: "Недель просрочки",
              render: (r) => {
                const i =
                  rows?.findIndex((x) => x.studentId === r.studentId) ?? 0;
                return (
                  <div className="w-24">
                    <Input
                      data-cell={`weeks-${i}`}
                      inputMode="numeric"
                      className={cellInput}
                      value={r.weeks}
                      disabled={readOnly || saving}
                      aria-label={`Недель просрочки: ${studentName.get(r.studentId)?.full_name}`}
                      onChange={(e) =>
                        update(r.studentId, {
                          weeks: e.target.value.replace(/\D/g, "").slice(0, 2),
                        })
                      }
                      onKeyDown={(e) => jump(e, "weeks", i)}
                    />
                  </div>
                );
              },
            },
            {
              key: "date",
              header: "Выставлена",
              render: (r) => (
                <span className="font-mono text-[13px]">
                  {formatDate(r.date)}
                </span>
              ),
            },
            {
              key: "status",
              header: "Статус",
              render: (r) =>
                r.error ? (
                  <Badge tone="danger" dot>
                    Ошибка
                  </Badge>
                ) : isDirty(r) ? (
                  <Badge tone="warning" dot>
                    Изменена
                  </Badge>
                ) : r.gradeId ? (
                  <Badge tone="success" dot>
                    Сохранена
                  </Badge>
                ) : (
                  <Badge tone="neutral">Не выставлена</Badge>
                ),
            },
            {
              key: "actions",
              header: "",
              align: "right",
              render: (r) =>
                r.gradeId ? (
                  <div className="flex justify-end gap-1">
                    <Tooltip text="Комментарии">
                      <button
                        aria-label="Комментарии"
                        onClick={() =>
                          setCommentsFor({
                            gradeId: r.gradeId!,
                            studentName:
                              studentName.get(r.studentId)?.full_name ?? "",
                          })
                        }
                        className="relative grid h-9 w-9 place-items-center rounded-lg text-ink-soft hover:bg-primary-soft hover:text-primary"
                      >
                        <MessageSquare className="h-4 w-4" />
                        {r.commentsCount > 0 && (
                          <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                            {r.commentsCount}
                          </span>
                        )}
                      </button>
                    </Tooltip>
                    {!readOnly && (
                      <Tooltip text="Удалить оценку">
                        <button
                          aria-label="Удалить оценку"
                          onClick={() => setDeleting(r)}
                          className="grid h-9 w-9 place-items-center rounded-lg text-ink-soft hover:bg-danger-bg hover:text-danger"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </Tooltip>
                    )}
                  </div>
                ) : null,
            },
          ]}
        />
      )}

      {rows && rows.length > 0 && !readOnly && (
        <div className="sticky bottom-4 z-10 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-white px-5 py-3.5 shadow-pop">
          <p className="text-sm text-ink-soft">
            Оценки выставлены: <b className="text-ink">{filled}</b> из{" "}
            <b className="text-ink">{rows.length}</b>
            {dirtyCount > 0 && (
              <>
                {" "}
                · Несохранённых изменений:{" "}
                <b className="text-warning-fg">{dirtyCount}</b>
              </>
            )}
          </p>
          <Button
            icon={Save}
            loading={saving}
            disabled={dirtyCount === 0}
            onClick={save}
          >
            Сохранить оценки
          </Button>
        </div>
      )}

      <GradeCommentsDrawer
        target={commentsFor}
        readOnly={readOnly}
        teacherId={teacherId}
        onClose={() => setCommentsFor(null)}
        onCountChange={(gid, n) =>
          setRows(
            (rs) =>
              rs?.map((r) =>
                r.gradeId === gid ? { ...r, commentsCount: n } : r,
              ) ?? rs,
          )
        }
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={removeGrade}
        danger
        title="Удалить оценку?"
        confirmLabel="Удалить"
        text={
          <>
            Оценка студента{" "}
            <b className="text-ink">
              {deleting ? studentName.get(deleting.studentId)?.full_name : ""}
            </b>{" "}
            будет удалена, рейтинг пересчитается.
          </>
        }
      />
      <ConfirmDialog
        open={!!pending}
        onClose={() => setPending(null)}
        onConfirm={() => {
          pending?.();
          setPending(null);
        }}
        title="Отменить несохранённые изменения?"
        confirmLabel="Отменить изменения"
        text="Введённые, но не сохранённые оценки будут потеряны."
      />
    </>
  );
}
