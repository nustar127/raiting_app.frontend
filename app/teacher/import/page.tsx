"use client";
import {
  CheckCircle2,
  FileDown,
  FileSearch,
  FileUp,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, StatCard } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { FormField, Input, Select } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/ui/Overlay";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/Toast";
import { ApiError, api, downloadFile } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import {
  clampDate,
  todayIso,
  type Assignment,
  type ModuleItem,
  type WorkWeight,
} from "@/lib/grades";
import type { Paginated } from "@/lib/types";

interface PreviewRow {
  row: number;
  record_book_number: string;
  full_name: string | null;
  value: number | string | null;
  weeks_late: number | string | null;
  existing_value: number | null;
  status: "ok" | "overwrite" | "error";
  message: string | null;
}
interface Preview {
  dry_run: true;
  summary: { total: number; valid: number; invalid: number };
  rows: PreviewRow[];
}
interface ImportResult {
  saved: number;
  failed: number;
  status: "success" | "partial" | "failed";
  errors: { row: number; field: string | null; message: string }[];
}

const STATUS = {
  success: { tone: "success", text: "Импорт выполнен" },
  partial: { tone: "warning", text: "Импорт выполнен частично" },
  failed: { tone: "danger", text: "Импорт не выполнен" },
} as const;

const label = (a: Assignment) =>
  `${a.curriculum.discipline.code} · ${a.curriculum.group.name} · ${a.period.name}`;

export default function ImportGradesPage() {
  const toast = useToast();

  const [assignments, setAssignments] = useState<Assignment[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [assignmentId, setAssignmentId] = useState("");
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [works, setWorks] = useState<WorkWeight[] | null>(null);
  const [moduleId, setModuleId] = useState("");
  const [workId, setWorkId] = useState("");
  const [date, setDate] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const [preview, setPreview] = useState<Preview | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [importing, setImporting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "error" | "overwrite">("all");

  const assignment =
    assignments?.find((a) => String(a.id) === assignmentId) ?? null;
  const closed = assignment ? assignment.period.status !== "open" : false;

  // Дисциплины преподавателя (открытые периоды — первыми)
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

  // Модули выбранного плана и дата по умолчанию
  useEffect(() => {
    setModules([]);
    setModuleId("");
    if (!assignment) return;
    setDate(
      clampDate(
        todayIso(),
        assignment.period.start_date.slice(0, 10),
        assignment.period.end_date.slice(0, 10),
      ),
    );
    let off = false;
    api<Paginated<ModuleItem>>("/modules", {
      query: { curriculum_id: assignment.curriculum_id, per_page: 100 },
    })
      .then((r) => {
        if (off) return;
        const list = [...r.data].sort(
          (a, b) => a.order_number - b.order_number,
        );
        setModules(list);
        if (list[0]) setModuleId(String(list[0].id));
      })
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [assignment]);

  // Виды работ выбранного модуля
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
        if (list[0]) setWorkId(String(list[0].work_type_id));
      })
      .catch(() => {
        if (!off) setWorks([]);
      });
    return () => {
      off = true;
    };
  }, [assignment, moduleId]);

  // Любое изменение условий делает предпросмотр неактуальным
  useEffect(() => {
    setPreview(null);
    setResult(null);
    setError(null);
    setFilter("all");
  }, [assignmentId, moduleId, workId, date, file]);

  const ready =
    !!assignment && !!moduleId && !!workId && !!date && !!file && !closed;

  const buildForm = () => {
    const fd = new FormData();
    fd.append("file", file!);
    fd.append("module_id", moduleId);
    fd.append("work_type_id", workId);
    fd.append("period_id", String(assignment!.period_id));
    fd.append("date_assigned", date);
    return fd;
  };

  const template = async (format: "csv" | "xlsx") => {
    try {
      await downloadFile(
        "/import/grades/template",
        { format },
        `grades-template.${format}`,
      );
    } catch (e) {
      toast({
        type: "error",
        title: "Не удалось скачать шаблон",
        text: e instanceof ApiError ? e.message : undefined,
      });
    }
  };

  const fail = (e: unknown, fallback: string) =>
    setError(
      e instanceof ApiError
        ? (e.fieldError("file") ??
            e.fieldError("module_id") ??
            e.fieldError("work_type_id") ??
            e.fieldError("date_assigned") ??
            e.message)
        : fallback,
    );

  const check = async () => {
    setChecking(true);
    setError(null);
    try {
      setPreview(
        await api<Preview>("/import/grades", {
          method: "POST",
          form: buildForm(),
          query: { dry_run: 1 },
        }),
      );
    } catch (e) {
      fail(e, "Не удалось проверить файл.");
    } finally {
      setChecking(false);
    }
  };

  const runImport = async () => {
    setConfirmOpen(false);
    setImporting(true);
    setError(null);
    try {
      const res = await api<ImportResult>("/import/grades", {
        method: "POST",
        form: buildForm(),
      });
      setResult(res);
      setPreview(null);
      if (res.saved > 0)
        toast({
          type: "success",
          title: `Импортировано оценок: ${res.saved}`,
          text: "Рейтинг студентов пересчитывается.",
        });
    } catch (e) {
      fail(e, "Не удалось выполнить импорт.");
    } finally {
      setImporting(false);
    }
  };

  const overwrite =
    preview?.rows.filter((r) => r.status === "overwrite").length ?? 0;
  const rows = useMemo(
    () =>
      (preview?.rows ?? []).filter(
        (r) => filter === "all" || r.status === filter,
      ),
    [preview, filter],
  );

  const startOver = () => {
    setFile(null);
    setResult(null);
    setPreview(null);
    setError(null);
  };

  if (assignments !== null && assignments.length === 0) {
    return (
      <>
        <PageHeader
          title="Импорт оценок"
          description="Загрузка оценок из файла CSV или Excel"
        />
        <Card>
          <EmptyState
            icon={FileUp}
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
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Импорт оценок"
        description="Загрузка оценок из файла CSV или Excel: сначала проверка, затем импорт"
      />

      {closed && (
        <div
          role="status"
          className="mb-5 rounded-ctl border border-line bg-neutral-bg px-4 py-3 text-sm text-neutral-fg"
        >
          Период закрыт: импорт оценок недоступен.
        </div>
      )}

      {/* Шаг 1: условия и файл */}
      <Card className="mb-6 p-5">
        <h2 className="mb-4 text-lg font-bold text-ink">
          1. Куда импортировать
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField label="Дисциплина, группа и период" htmlFor="i-assignment">
            <Select
              id="i-assignment"
              value={assignmentId}
              disabled={!assignments}
              onChange={(e) => setAssignmentId(e.target.value)}
            >
              {!assignments && <option>Загрузка...</option>}
              {assignments?.map((a) => (
                <option key={a.id} value={a.id}>
                  {label(a)}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField
            label="Дата выставления"
            htmlFor="i-date"
            hint="Применяется ко всем оценкам из файла"
          >
            <Input
              id="i-date"
              type="date"
              mono
              value={date}
              disabled={closed}
              min={assignment?.period.start_date.slice(0, 10)}
              max={assignment?.period.end_date.slice(0, 10)}
              onChange={(e) => setDate(e.target.value)}
            />
          </FormField>
          <FormField label="Модуль" htmlFor="i-module">
            <Select
              id="i-module"
              value={moduleId}
              onChange={(e) => setModuleId(e.target.value)}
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
          <FormField label="Вид работы" htmlFor="i-work">
            <Select
              id="i-work"
              value={workId}
              onChange={(e) => setWorkId(e.target.value)}
              disabled={!works?.length}
            >
              {works === null && <option value="">Загрузка...</option>}
              {works?.length === 0 && <option value="">Нет видов работ</option>}
              {works?.map((w) => (
                <option key={w.id} value={w.work_type_id}>
                  {w.work_type.name}
                </option>
              ))}
            </Select>
          </FormField>
        </div>
      </Card>

      <Card className="mb-6 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink">2. Файл с оценками</h2>
            <p className="mt-0.5 text-sm text-ink-soft">
              Колонки:{" "}
              <span className="font-mono text-[13px] text-ink">
                record_book_number
              </span>
              , <span className="font-mono text-[13px] text-ink">value</span>,{" "}
              <span className="font-mono text-[13px] text-ink">weeks_late</span>
              . Если оценка уже есть, она будет перезаписана.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              icon={FileDown}
              onClick={() => template("csv")}
            >
              Шаблон CSV
            </Button>
            <Button
              size="sm"
              variant="outline"
              icon={FileDown}
              onClick={() => template("xlsx")}
            >
              Шаблон XLSX
            </Button>
          </div>
        </div>
        <FileDropzone file={file} onFile={setFile} />
        {error && (
          <div
            role="alert"
            className="mt-4 rounded-ctl border border-[#F7C6CE] bg-danger-bg px-4 py-3 text-sm text-danger-fg"
          >
            {error}
          </div>
        )}
        {!result && (
          <div className="mt-5 flex justify-end">
            <Button
              icon={FileSearch}
              loading={checking}
              disabled={!ready || importing}
              onClick={check}
            >
              Проверить файл
            </Button>
          </div>
        )}
      </Card>

      {/* Шаг 3: предпросмотр */}
      {preview && (
        <section>
          <h2 className="mb-3 text-lg font-bold text-ink">
            3. Результат проверки
          </h2>
          <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Строк в файле"
              value={formatNumber(preview.summary.total)}
            />
            <StatCard
              label="Готово к импорту"
              value={formatNumber(preview.summary.valid)}
              badge={
                <Badge tone="success" dot>
                  Без ошибок
                </Badge>
              }
            />
            <StatCard
              label="Перезапись"
              value={formatNumber(overwrite)}
              hint="оценка уже была выставлена"
              badge={<Badge tone="warning">Внимание</Badge>}
            />
            <StatCard
              label="С ошибками"
              value={formatNumber(preview.summary.invalid)}
              hint="эти строки не импортируются"
              badge={
                <Badge tone="danger" dot>
                  Ошибки
                </Badge>
              }
            />
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="w-full sm:w-64">
              <Select
                value={filter}
                onChange={(e) => setFilter(e.target.value as typeof filter)}
                aria-label="Фильтр строк"
              >
                <option value="all">Все строки</option>
                <option value="error">Только с ошибками</option>
                <option value="overwrite">Только перезапись</option>
              </Select>
            </div>
            <Button
              icon={Upload}
              loading={importing}
              disabled={preview.summary.valid === 0}
              onClick={() =>
                overwrite > 0 || preview.summary.invalid > 0
                  ? setConfirmOpen(true)
                  : runImport()
              }
            >
              Импортировать оценки: {preview.summary.valid}
            </Button>
          </div>

          <DataTable<PreviewRow>
            rows={rows}
            rowKey={(r) => r.row}
            rowClassName={(r) =>
              r.status === "error" ? "bg-[#FFFAFA]" : undefined
            }
            empty={
              <EmptyState
                icon={FileSearch}
                title="Строки не найдены"
                text="Измените фильтр."
              />
            }
            columns={[
              {
                key: "row",
                header: "Строка",
                className: "w-24",
                render: (r) => (
                  <span className="font-mono text-[13px]">{r.row}</span>
                ),
              },
              {
                key: "book",
                header: "Зачётка",
                render: (r) => (
                  <span className="font-mono text-[13px]">
                    {r.record_book_number || "—"}
                  </span>
                ),
              },
              {
                key: "student",
                header: "Студент",
                render: (r) => (
                  <div>
                    <div className="font-semibold text-ink">
                      {r.full_name ?? "Не найден"}
                    </div>
                    {r.message && (
                      <div
                        role="alert"
                        className="mt-0.5 text-[13px] text-danger"
                      >
                        {r.message}
                      </div>
                    )}
                  </div>
                ),
              },
              {
                key: "value",
                header: "Оценка",
                render: (r) => (
                  <span className="font-mono font-semibold">
                    {r.value ?? "—"}
                  </span>
                ),
              },
              {
                key: "weeks",
                header: "Недель просрочки",
                render: (r) => (
                  <span className="font-mono">{r.weeks_late ?? 0}</span>
                ),
              },
              {
                key: "existing",
                header: "Было",
                render: (r) =>
                  r.existing_value === null ? (
                    <span className="text-ink-faint">—</span>
                  ) : (
                    <span className="font-mono text-warning-fg">
                      {r.existing_value}
                    </span>
                  ),
              },
              {
                key: "status",
                header: "Статус",
                render: (r) =>
                  r.status === "ok" ? (
                    <Badge tone="success" dot>
                      Новая оценка
                    </Badge>
                  ) : r.status === "overwrite" ? (
                    <Badge tone="warning" dot>
                      Перезапись
                    </Badge>
                  ) : (
                    <Badge tone="danger" dot>
                      Ошибка
                    </Badge>
                  ),
              },
            ]}
            footer={{
              page: 1,
              lastPage: 1,
              total: preview.rows.length,
              shown: rows.length,
              noun: "строк",
              onPage: () => {},
            }}
          />
        </section>
      )}

      {/* Итог импорта */}
      {result && (
        <Card className="p-6">
          <div className="flex flex-wrap items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-success-fg" />
            <h2 className="text-lg font-bold text-ink">Импорт завершён</h2>
            <Badge tone={STATUS[result.status].tone} dot>
              {STATUS[result.status].text}
            </Badge>
          </div>
          <p className="mt-2 text-sm text-ink-soft">
            Сохранено: <b className="text-ink">{result.saved}</b> · Ошибок:{" "}
            <b className="text-ink">{result.failed}</b>. Рейтинг студентов
            пересчитывается, обновите его через минуту.
          </p>
          {result.errors.length > 0 && (
            <div className="mt-4 max-h-64 overflow-auto rounded-card border border-line">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-[#FAFBFD] text-xs uppercase tracking-wide text-ink-soft">
                  <tr>
                    <th className="px-4 py-2.5">Строка</th>
                    <th className="px-4 py-2.5">Поле</th>
                    <th className="px-4 py-2.5">Сообщение</th>
                  </tr>
                </thead>
                <tbody>
                  {result.errors.map((e, i) => (
                    <tr key={i} className="border-t border-line">
                      <td className="px-4 py-2.5 font-mono">{e.row}</td>
                      <td className="px-4 py-2.5 font-mono text-[13px]">
                        {e.field ?? "—"}
                      </td>
                      <td className="px-4 py-2.5 text-danger">{e.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <Button onClick={startOver}>Загрузить другой файл</Button>
            <Link
              href="/teacher/rating"
              className="inline-flex h-10 items-center rounded-ctl border border-line bg-white px-4 text-sm font-semibold text-ink shadow-card hover:bg-app"
            >
              Открыть рейтинг
            </Link>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={runImport}
        title="Выполнить импорт?"
        confirmLabel="Импортировать"
        text={
          <>
            Будет сохранено оценок:{" "}
            <b className="text-ink">{preview?.summary.valid}</b>.
            {overwrite > 0 && (
              <>
                {" "}
                Из них перезапишут существующие:{" "}
                <b className="text-ink">{overwrite}</b>.
              </>
            )}
            {(preview?.summary.invalid ?? 0) > 0 && (
              <>
                {" "}
                Строки с ошибками (
                <b className="text-ink">{preview?.summary.invalid}</b>) будут
                пропущены.
              </>
            )}
          </>
        }
      />
    </>
  );
}
