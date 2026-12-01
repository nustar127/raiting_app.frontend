"use client";
import { CalendarDays, Layers, UserCheck } from "lucide-react";
import { useState } from "react";
import { CrudTab, type CrudConfig } from "@/components/reference/CrudTab";
import { Badge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";
import { Tabs } from "@/components/ui/Tabs";

interface PlanRef {
  id?: number;
  discipline?: { name: string; code: string };
  group?: { name: string };
  course_number?: number;
  semester_number?: number;
}
interface CurriculumRow {
  id: number;
  discipline_id: number;
  group_id: number;
  course_number: number;
  semester_number: number;
  discipline: { id: number; name: string; code: string };
  group: { id: number; name: string; current_course: number };
  modules_count: number;
}
interface ModuleRow {
  id: number;
  curriculum_id: number;
  name: string;
  order_number: number;
  curriculum?: PlanRef;
}
interface AssignmentRow {
  id: number;
  teacher_id: number;
  curriculum_id: number;
  period_id: number;
  teacher?: { id: number; full_name: string };
  curriculum?: PlanRef;
  period?: { id: number; name: string; status: "open" | "closed" };
}

/** «РППБА · 514371 · 3 сем.» */
function planLabel(c?: PlanRef, fallbackId?: number) {
  if (!c?.discipline) return `Учебный план №${c?.id ?? fallbackId ?? "?"}`;
  return `${c.discipline.code} · ${c.group?.name ?? "—"} · ${c.semester_number} сем.`;
}

const mono = (v: string | number) => (
  <span className="font-mono text-[13px]">{v}</span>
);
const strong = (v: string) => (
  <span className="font-semibold text-ink">{v}</span>
);
const planSource = {
  endpoint: "/curricula",
  label: (c: PlanRef) => planLabel(c),
};

const curricula: CrudConfig<CurriculumRow> = {
  endpoint: "/curricula",
  icon: CalendarDays,
  createLabel: "Добавить план",
  createTitle: "Создание учебного плана",
  editTitle: "Редактирование учебного плана",
  createdToast: "Учебный план создан",
  updatedToast: "Изменения сохранены",
  deletedToast: "Учебный план удалён",
  deleteTitle: "Удалить учебный план?",
  deleteText: (r) => (
    <>
      План <b className="text-ink">{r.discipline?.name}</b> для группы{" "}
      <b className="text-ink">{r.group?.name}</b> ({r.semester_number} семестр)
      будет удалён. Если у него есть модули, веса или оценки, система не
      позволит удалить его.
    </>
  ),
  emptyTitle: "Учебные планы не найдены",
  filters: [
    {
      key: "group_id",
      allLabel: "Все группы",
      source: { endpoint: "/groups", label: (g: { name: string }) => g.name },
    },
    {
      key: "discipline_id",
      allLabel: "Все дисциплины",
      source: {
        endpoint: "/disciplines",
        label: (d: { code: string; name: string }) => `${d.code} — ${d.name}`,
      },
    },
    {
      key: "course_number",
      allLabel: "Все курсы",
      options: [1, 2, 3, 4, 5, 6].map((c) => ({
        value: String(c),
        label: `${c} курс`,
      })),
    },
    {
      key: "semester_number",
      allLabel: "Все семестры",
      options: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((s) => ({
        value: String(s),
        label: `${s} семестр`,
      })),
    },
  ],
  columns: [
    {
      key: "discipline",
      header: "Дисциплина",
      render: (r) => (
        <div>
          <div className="font-semibold text-ink">{r.discipline?.name}</div>
          <div className="font-mono text-[13px] text-ink-soft">
            {r.discipline?.code}
          </div>
        </div>
      ),
    },
    {
      key: "group",
      header: "Группа",
      render: (r) => (
        <Badge tone="neutral">
          <span className="font-mono">{r.group?.name}</span>
        </Badge>
      ),
    },
    {
      key: "course_number",
      header: "Курс",
      sortable: true,
      render: (r) => <Badge tone="role">{r.course_number} курс</Badge>,
    },
    {
      key: "semester_number",
      header: "Семестр",
      sortable: true,
      render: (r) => mono(r.semester_number),
    },
    {
      key: "modules_count",
      header: "Модулей",
      render: (r) => mono(r.modules_count),
    },
  ],
  fields: [
    {
      key: "discipline_id",
      label: "Дисциплина",
      kind: "select",
      placeholder: "Выберите дисциплину...",
      source: {
        endpoint: "/disciplines",
        label: (d: { code: string; name: string }) => `${d.code} — ${d.name}`,
      },
    },
    {
      key: "group_id",
      label: "Группа",
      kind: "select",
      placeholder: "Выберите группу...",
      source: { endpoint: "/groups", label: (g: { name: string }) => g.name },
    },
    {
      key: "course_number",
      label: "Курс",
      kind: "number",
      mono: true,
      placeholder: "2",
      hint: "От 1 до 6",
    },
    {
      key: "semester_number",
      label: "Семестр",
      kind: "number",
      mono: true,
      placeholder: "3",
      hint: "Сочетание «дисциплина + группа + семестр» должно быть уникальным",
    },
  ],
};

const modules: CrudConfig<ModuleRow> = {
  endpoint: "/modules",
  icon: Layers,
  createLabel: "Добавить модуль",
  createTitle: "Создание модуля",
  editTitle: "Редактирование модуля",
  createdToast: "Модуль создан",
  updatedToast: "Изменения сохранены",
  deletedToast: "Модуль удалён",
  deleteTitle: "Удалить модуль?",
  deleteText: (r) => (
    <>
      Модуль <b className="text-ink">{r.name}</b> будет удалён. Если по нему
      есть веса или оценки, система не позволит удалить его.
    </>
  ),
  emptyTitle: "Модули не найдены",
  searchPlaceholder: "Поиск по названию модуля...",
  filters: [
    { key: "curriculum_id", allLabel: "Все учебные планы", source: planSource },
  ],
  columns: [
    {
      key: "order_number",
      header: "№",
      render: (r) => (
        <Badge tone="role">
          <span className="font-mono">{r.order_number}</span>
        </Badge>
      ),
    },
    { key: "name", header: "Название", render: (r) => strong(r.name) },
    {
      key: "curriculum",
      header: "Учебный план",
      render: (r) => (
        <span className="text-ink-soft">
          {planLabel(r.curriculum, r.curriculum_id)}
        </span>
      ),
    },
  ],
  fields: [
    {
      key: "curriculum_id",
      label: "Учебный план",
      kind: "select",
      placeholder: "Выберите учебный план...",
      source: planSource,
    },
    {
      key: "name",
      label: "Название",
      kind: "text",
      placeholder: "Например, Модуль 1",
    },
    {
      key: "order_number",
      label: "Порядковый номер",
      kind: "number",
      mono: true,
      placeholder: "1",
      hint: "В плане может быть не более 4 модулей",
    },
  ],
};

const assignments: CrudConfig<AssignmentRow> = {
  endpoint: "/teacher-assignments",
  icon: UserCheck,
  createLabel: "Добавить привязку",
  createTitle: "Привязка преподавателя",
  editTitle: "",
  noEdit: true,
  createdToast: "Преподаватель привязан",
  updatedToast: "Изменения сохранены",
  deletedToast: "Привязка удалена",
  deleteTitle: "Удалить привязку?",
  deleteText: (r) => (
    <>
      Преподаватель <b className="text-ink">{r.teacher?.full_name}</b> потеряет
      доступ к дисциплине{" "}
      <b className="text-ink">{planLabel(r.curriculum, r.curriculum_id)}</b> в
      этом периоде.
    </>
  ),
  emptyTitle: "Привязки не найдены",
  filters: [
    {
      key: "teacher_id",
      allLabel: "Все преподаватели",
      source: {
        endpoint: "/teachers",
        label: (t: { full_name: string }) => t.full_name,
      },
    },
    {
      key: "period_id",
      allLabel: "Все периоды",
      source: { endpoint: "/periods", label: (p: { name: string }) => p.name },
    },
  ],
  columns: [
    {
      key: "teacher",
      header: "Преподаватель",
      render: (r) => strong(r.teacher?.full_name ?? `№${r.teacher_id}`),
    },
    {
      key: "curriculum",
      header: "Учебный план",
      render: (r) => (
        <span className="text-ink-soft">
          {planLabel(r.curriculum, r.curriculum_id)}
        </span>
      ),
    },
    {
      key: "period",
      header: "Период",
      render: (r) => r.period?.name ?? `№${r.period_id}`,
    },
    {
      key: "status",
      header: "Статус периода",
      render: (r) =>
        r.period ? (
          r.period.status === "open" ? (
            <Badge tone="success" dot>
              Открыт
            </Badge>
          ) : (
            <Badge tone="neutral" dot>
              Закрыт
            </Badge>
          )
        ) : (
          "—"
        ),
    },
  ],
  fields: [
    {
      key: "teacher_id",
      label: "Преподаватель",
      kind: "select",
      placeholder: "Выберите преподавателя...",
      source: {
        endpoint: "/teachers",
        label: (t: { full_name: string }) => t.full_name,
      },
    },
    {
      key: "curriculum_id",
      label: "Учебный план",
      kind: "select",
      placeholder: "Выберите учебный план...",
      source: planSource,
    },
    {
      key: "period_id",
      label: "Период",
      kind: "select",
      placeholder: "Выберите период...",
      source: { endpoint: "/periods", label: (p: { name: string }) => p.name },
    },
  ],
};

const TABS = [
  { id: "curricula", label: "Планы" },
  { id: "modules", label: "Модули" },
  { id: "assignments", label: "Привязки преподавателей" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default function CurriculaPage() {
  const [tab, setTab] = useState<TabId>("curricula");
  return (
    <>
      <PageHeader
        title="Учебные планы"
        description="Планы, модули и привязка преподавателей к дисциплинам"
      />
      <div className="mb-5">
        <Tabs tabs={[...TABS]} value={tab} onChange={setTab} />
      </div>
      {tab === "curricula" && <CrudTab key="curricula" config={curricula} />}
      {tab === "modules" && <CrudTab key="modules" config={modules} />}
      {tab === "assignments" && (
        <CrudTab key="assignments" config={assignments} />
      )}
    </>
  );
}
