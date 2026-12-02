"use client";
import {
  Layers,
  Lock,
  Pencil,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  WeightFormModal,
  type WeightRequest,
} from "@/components/weights/WeightFormModal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField, Select } from "@/components/ui/Field";
import { ConfirmDialog, Modal } from "@/components/ui/Overlay";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { Tooltip } from "@/components/ui/Tooltip";
import { ApiError, api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Paginated, Period } from "@/lib/types";
import { fmtWeight, isUnit, sumWeights, type Weight } from "@/lib/weights";

interface PlanOption {
  id: number;
  course_number: number;
  semester_number: number;
  discipline: { name: string; code: string };
  group: { name: string };
}
interface ModuleItem {
  id: number;
  name: string;
  order_number: number;
}
interface WorkType {
  id: number;
  name: string;
  code: string;
}

const planLabel = (p: PlanOption) =>
  `${p.discipline.code} · ${p.group.name} · ${p.semester_number} сем.`;

function SumBadge({ list }: { list: Weight[] }) {
  if (list.length === 0) return <Badge tone="neutral">Веса не заданы</Badge>;
  const sum = sumWeights(list);
  return isUnit(sum) ? (
    <Badge tone="success" dot>
      Сумма весов: {fmtWeight(sum)}
    </Badge>
  ) : (
    <Badge tone="danger" dot>
      Сумма весов: {fmtWeight(sum)} — должна быть 1
    </Badge>
  );
}

function StatusBadge({ w }: { w?: Weight }) {
  if (!w) return <Badge tone="neutral">Не задан</Badge>;
  return w.is_approved ? (
    <Badge tone="success" dot>
      Утверждён
    </Badge>
  ) : (
    <Badge tone="warning" dot>
      Черновик
    </Badge>
  );
}

const WeightValue = ({ w }: { w?: Weight }) =>
  w ? (
    <span className="font-mono text-sm font-semibold text-ink">
      {fmtWeight(w.weight_value)}{" "}
      <span className="font-normal text-ink-soft">
        ({Math.round(w.weight_value * 100)}%)
      </span>
    </span>
  ) : (
    <span className="text-ink-faint">—</span>
  );

/** admin — редактирование черновика; dean — просмотр и утверждение */
export function WeightsView({ mode }: { mode: "admin" | "dean" }) {
  const toast = useToast();
  const isAdmin = mode === "admin";

  const [periods, setPeriods] = useState<Period[] | null>(null);
  const [periodId, setPeriodId] = useState("");
  const [plans, setPlans] = useState<PlanOption[] | null>(null);
  const [planId, setPlanId] = useState("");
  const [weights, setWeights] = useState<Weight[] | null>(null);
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [workTypes, setWorkTypes] = useState<WorkType[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [request, setRequest] = useState<WeightRequest | null>(null);
  const [deleting, setDeleting] = useState<Weight | null>(null);
  const [approveOpen, setApproveOpen] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const period = periods?.find((p) => String(p.id) === periodId) ?? null;
  const fail = (e: unknown) =>
    setError(
      e instanceof ApiError ? e.message : "Не удалось загрузить данные.",
    );

  // Периоды и виды работ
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
        fail(e);
      });
    if (isAdmin) {
      api<Paginated<WorkType>>("/work-types", { query: { per_page: 100 } })
        .then((r) => setWorkTypes(r.data))
        .catch(() => {});
    }
  }, [isAdmin]);

  // Учебные планы факультета периода (только курсы, для которых период активен)
  useEffect(() => {
    setPlanId("");
    setWeights(null);
    setPlans(null);
    if (!period) return;
    let cancelled = false;
    api<Paginated<PlanOption>>("/curricula", {
      query: { faculty_id: period.faculty_id, per_page: 100 },
    })
      .then((r) => {
        if (!cancelled)
          setPlans(
            r.data.filter((c) => period.courses.includes(c.course_number)),
          );
      })
      .catch((e) => {
        if (!cancelled) {
          setPlans([]);
          fail(e);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [period]);

  const load = useCallback(async () => {
    if (!periodId || !planId) return;
    try {
      const [w, m] = await Promise.all([
        api<Paginated<Weight>>("/weights", {
          query: { period_id: periodId, curriculum_id: planId, per_page: 100 },
        }),
        api<Paginated<ModuleItem>>("/modules", {
          query: { curriculum_id: planId, per_page: 100 },
        }),
      ]);
      setWeights(w.data);
      setModules([...m.data].sort((a, b) => a.order_number - b.order_number));
      setError(null);
    } catch (e) {
      setWeights([]);
      fail(e);
    }
  }, [periodId, planId]);

  useEffect(() => {
    setWeights(null);
    load();
  }, [load]);

  const byLevel = (level: Weight["level"]) =>
    (weights ?? []).filter((w) => w.level === level);
  const disciplineWeight = byLevel("discipline")[0];
  const moduleWeights = new Map(byLevel("module").map((w) => [w.module_id, w]));
  const worksOf = (id: number) =>
    byLevel("work")
      .filter((w) => w.module_id === id)
      .sort((a, b) =>
        (a.work_type?.name ?? "").localeCompare(b.work_type?.name ?? ""),
      );

  const planStatus = useMemo(() => {
    if (!weights || weights.length === 0)
      return <Badge tone="neutral">Веса не заданы</Badge>;
    const approved = weights.find((w) => w.is_approved);
    return weights.every((w) => w.is_approved) ? (
      <Badge tone="success" dot>
        Утверждено
        {approved?.approved_at ? ` ${formatDate(approved.approved_at)}` : ""}
      </Badge>
    ) : (
      <Badge tone="warning" dot>
        Черновик
      </Badge>
    );
  }, [weights]);

  const saved = () => {
    setRequest(null);
    toast({ type: "success", title: "Вес сохранён" });
    load();
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api(`/weights/${deleting.id}`, { method: "DELETE" });
      toast({ type: "success", title: "Вес удалён" });
      load();
    } catch (e) {
      toast({
        type: "error",
        title: "Не удалось удалить",
        text: e instanceof ApiError ? e.message : undefined,
      });
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  };

  const approve = async () => {
    if (!period) return;
    setBusy(true);
    setProblems([]);
    try {
      const res = await api<{ message: string }>(
        `/periods/${period.id}/weights/approve`,
        { method: "POST" },
      );
      toast({ type: "success", title: res.message || "Веса утверждены" });
      setApproveOpen(false);
      load();
    } catch (e) {
      if (e instanceof ApiError && e.status === 422)
        setProblems(e.errors?.weights ?? [e.message]);
      else
        toast({
          type: "error",
          title: "Не удалось утвердить веса",
          text: e instanceof ApiError ? e.message : undefined,
        });
    } finally {
      setBusy(false);
    }
  };

  const iconBtn =
    "grid h-9 w-9 place-items-center rounded-lg text-ink-soft transition-colors";
  const RowActions = ({ w, onEdit }: { w: Weight; onEdit: () => void }) =>
    w.is_approved ? (
      <Tooltip text="Утверждённый вес нельзя изменить">
        <span className={`${iconBtn} cursor-not-allowed`}>
          <Lock className="h-4 w-4" />
        </span>
      </Tooltip>
    ) : (
      <div className="flex justify-end gap-1">
        <Tooltip text="Изменить">
          <button
            aria-label="Изменить"
            onClick={onEdit}
            className={`${iconBtn} hover:bg-primary-soft hover:text-primary`}
          >
            <Pencil className="h-4 w-4" />
          </button>
        </Tooltip>
        <Tooltip text="Удалить">
          <button
            aria-label="Удалить"
            onClick={() => setDeleting(w)}
            className={`${iconBtn} hover:bg-danger-bg hover:text-danger`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </Tooltip>
      </div>
    );

  const ready = !!period && !!planId;

  return (
    <>
      <PageHeader
        title={isAdmin ? "Весовые коэффициенты" : "Утверждение весов"}
        description={
          isAdmin
            ? "Веса дисциплин, модулей и видов работ по периодам. Деканат утверждает готовые веса"
            : "Проверка весовых коэффициентов и утверждение их на период"
        }
      />

      <Card className="mb-6 p-5">
        <div className="grid items-end gap-4 md:grid-cols-[1fr_1fr_auto]">
          <FormField label="Период" htmlFor="w-period">
            <Select
              id="w-period"
              value={periodId}
              onChange={(e) => setPeriodId(e.target.value)}
              disabled={!periods?.length}
            >
              {!periods && <option>Загрузка...</option>}
              {periods?.length === 0 && <option value="">Нет периодов</option>}
              {periods?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {isAdmin && p.faculty ? ` · ${p.faculty.short_name}` : ""}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Учебный план" htmlFor="w-plan">
            <Select
              id="w-plan"
              value={planId}
              onChange={(e) => setPlanId(e.target.value)}
              disabled={!plans?.length}
            >
              <option value="" disabled>
                {plans === null
                  ? "Загрузка..."
                  : plans.length
                    ? "Выберите учебный план..."
                    : "Нет планов для курсов периода"}
              </option>
              {plans?.map((p) => (
                <option key={p.id} value={p.id}>
                  {planLabel(p)}
                </option>
              ))}
            </Select>
          </FormField>
          <div className="flex items-center gap-3 md:pb-0.5">
            {ready && planStatus}
            {!isAdmin && period && (
              <Button
                icon={ShieldCheck}
                onClick={() => {
                  setProblems([]);
                  setApproveOpen(true);
                }}
              >
                Утвердить веса периода
              </Button>
            )}
          </div>
        </div>
      </Card>

      {error && !weights?.length && (
        <Card className="mb-6">
          <EmptyState
            icon={SlidersHorizontal}
            title="Не удалось загрузить данные"
            text={error}
            action={
              <Button variant="outline" onClick={load}>
                Повторить
              </Button>
            }
          />
        </Card>
      )}

      {!ready && !error && (
        <Card>
          <EmptyState
            icon={SlidersHorizontal}
            title="Выберите период и учебный план"
            text="Здесь появятся веса дисциплины, модулей и видов работ."
          />
        </Card>
      )}

      {ready && weights === null && (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-56 w-full" />
        </div>
      )}

      {ready && weights !== null && !error && (
        <>
          {/* Вес дисциплины */}
          <Card className="mb-8 flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <h2 className="text-lg font-bold text-ink">Вес дисциплины</h2>
              <p className="mt-0.5 text-sm text-ink-soft">
                Необязательный параметр, задаётся для всего учебного плана
              </p>
            </div>
            <div className="flex items-center gap-4">
              <WeightValue w={disciplineWeight} />
              <StatusBadge w={disciplineWeight} />
              {isAdmin &&
                (disciplineWeight ? (
                  <RowActions
                    w={disciplineWeight}
                    onEdit={() =>
                      setRequest({
                        level: "discipline",
                        editing: disciplineWeight,
                      })
                    }
                  />
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    icon={Plus}
                    onClick={() => setRequest({ level: "discipline" })}
                  >
                    Задать вес
                  </Button>
                ))}
            </div>
          </Card>

          {/* Веса модулей */}
          <section className="mb-8">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-ink">Веса модулей</h2>
                <p className="mt-0.5 text-sm text-ink-soft">
                  Сумма весов всех модулей дисциплины должна быть равна 1
                </p>
              </div>
              <SumBadge list={byLevel("module")} />
            </div>
            <DataTable<ModuleItem>
              rows={modules}
              rowKey={(m) => m.id}
              empty={
                <EmptyState
                  icon={Layers}
                  title="В учебном плане нет модулей"
                  text="Добавьте модули в разделе «Учебные планы»."
                />
              }
              columns={[
                {
                  key: "module",
                  header: "Модуль",
                  render: (m) => (
                    <div className="flex items-center gap-3">
                      <Badge tone="role">
                        <span className="font-mono">{m.order_number}</span>
                      </Badge>
                      <span className="font-semibold text-ink">{m.name}</span>
                    </div>
                  ),
                },
                {
                  key: "value",
                  header: "Вес",
                  render: (m) => <WeightValue w={moduleWeights.get(m.id)} />,
                },
                {
                  key: "status",
                  header: "Статус",
                  render: (m) => <StatusBadge w={moduleWeights.get(m.id)} />,
                },
                ...(isAdmin
                  ? [
                      {
                        key: "actions",
                        header: "Действия",
                        align: "right" as const,
                        render: (m: ModuleItem) => {
                          const w = moduleWeights.get(m.id);
                          return w ? (
                            <RowActions
                              w={w}
                              onEdit={() =>
                                setRequest({
                                  level: "module",
                                  module: m,
                                  editing: w,
                                })
                              }
                            />
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              icon={Plus}
                              onClick={() =>
                                setRequest({ level: "module", module: m })
                              }
                            >
                              Задать вес
                            </Button>
                          );
                        },
                      },
                    ]
                  : []),
              ]}
            />
          </section>

          {/* Веса работ по модулям */}
          <section>
            <h2 className="text-lg font-bold text-ink">Веса видов работ</h2>
            <p className="mb-4 mt-0.5 text-sm text-ink-soft">
              Внутри каждого модуля сумма весов видов работ должна быть равна 1
            </p>
            <div className="space-y-6">
              {modules.map((m) => {
                const works = worksOf(m.id);
                return (
                  <div key={m.id}>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Badge tone="role">
                          <span className="font-mono">{m.order_number}</span>
                        </Badge>
                        <h3 className="text-base font-bold text-ink">
                          {m.name}
                        </h3>
                        <SumBadge list={works} />
                      </div>
                      {isAdmin && (
                        <Button
                          size="sm"
                          variant="outline"
                          icon={Plus}
                          onClick={() =>
                            setRequest({ level: "work", module: m })
                          }
                        >
                          Добавить вид работы
                        </Button>
                      )}
                    </div>
                    <DataTable<Weight>
                      rows={works}
                      rowKey={(w) => w.id}
                      empty={
                        <p className="px-5 py-6 text-sm text-ink-soft">
                          Для этого модуля виды работ не добавлены.
                        </p>
                      }
                      columns={[
                        {
                          key: "type",
                          header: "Вид работы",
                          render: (w) => (
                            <div>
                              <div className="font-semibold text-ink">
                                {w.work_type?.name ?? `№${w.work_type_id}`}
                              </div>
                              {w.work_type && (
                                <div className="font-mono text-[13px] text-ink-soft">
                                  {w.work_type.code}
                                </div>
                              )}
                            </div>
                          ),
                        },
                        {
                          key: "value",
                          header: "Вес",
                          render: (w) => <WeightValue w={w} />,
                        },
                        {
                          key: "deadline",
                          header: "Срок сдачи",
                          render: (w) => (
                            <span className="font-mono text-[13px]">
                              {formatDate(w.deadline_date)}
                            </span>
                          ),
                        },
                        {
                          key: "status",
                          header: "Статус",
                          render: (w) => <StatusBadge w={w} />,
                        },
                        ...(isAdmin
                          ? [
                              {
                                key: "actions",
                                header: "Действия",
                                align: "right" as const,
                                render: (w: Weight) => (
                                  <RowActions
                                    w={w}
                                    onEdit={() =>
                                      setRequest({
                                        level: "work",
                                        module: m,
                                        editing: w,
                                      })
                                    }
                                  />
                                ),
                              },
                            ]
                          : []),
                      ]}
                    />
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {isAdmin && period && ready && (
        <WeightFormModal
          request={request}
          onClose={() => setRequest(null)}
          period={period}
          curriculumId={Number(planId)}
          workTypes={workTypes}
          usedWorkTypeIds={
            request?.module
              ? worksOf(request.module.id)
                  .map((w) => w.work_type_id!)
                  .filter(Boolean)
              : []
          }
          onSaved={saved}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={busy}
        danger
        title="Удалить вес?"
        confirmLabel="Удалить"
        text="Значение веса будет удалено. После этого нужно задать его заново, чтобы сумма снова стала равной 1."
      />

      <Modal
        open={approveOpen}
        onClose={() => {
          setApproveOpen(false);
          setProblems([]);
        }}
        title="Утвердить веса периода?"
        width={500}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setApproveOpen(false);
                setProblems([]);
              }}
            >
              Отмена
            </Button>
            <Button loading={busy} onClick={approve}>
              Утвердить
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-soft">
          Будут утверждены веса всех учебных планов периода{" "}
          <b className="text-ink">{period?.name}</b>. Система проверит, что
          суммы весов модулей и видов работ равны 1. После утверждения веса
          нельзя изменить.
        </p>
        {problems.length > 0 && (
          <div
            role="alert"
            className="mt-4 rounded-ctl border border-[#F7C6CE] bg-danger-bg px-4 py-3 text-sm text-danger-fg"
          >
            <p className="font-semibold">Утвердить нельзя:</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5">
              {problems.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          </div>
        )}
      </Modal>
    </>
  );
}
