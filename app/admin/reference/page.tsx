"use client";
import {
  BookOpen,
  Building2,
  ClipboardList,
  Landmark,
  UsersRound,
} from "lucide-react";
import { useState } from "react";
import { CrudTab, type CrudConfig } from "@/components/reference/CrudTab";
import { Badge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";
import { Tabs } from "@/components/ui/Tabs";

interface FacultyRow {
  id: number;
  name: string;
  short_name: string;
  departments_count: number;
}
interface DepartmentRow {
  id: number;
  faculty_id: number;
  name: string;
  short_name: string;
  faculty: { id: number; short_name: string };
  teachers_count: number;
}
interface GroupRow {
  id: number;
  faculty_id: number;
  name: string;
  enrollment_year: number;
  current_course: number;
  faculty: { id: number; short_name: string };
  students_count: number;
}
interface DisciplineRow {
  id: number;
  department_id: number;
  name: string;
  code: string;
  department: { id: number; short_name: string; faculty_id: number };
}
interface WorkTypeRow {
  id: number;
  name: string;
  code: string;
}

const facultySource = {
  endpoint: "/faculties",
  label: (f: { short_name: string; name: string }) =>
    `${f.short_name} — ${f.name}`,
};
const departmentSource = {
  endpoint: "/departments",
  label: (d: { short_name: string; name: string }) =>
    `${d.short_name} — ${d.name}`,
};
const strong = (v: string) => (
  <span className="font-semibold text-ink">{v}</span>
);
const mono = (v: string | number) => (
  <span className="font-mono text-[13px]">{v}</span>
);

const faculties: CrudConfig<FacultyRow> = {
  endpoint: "/faculties",
  icon: Landmark,
  createLabel: "Добавить факультет",
  createTitle: "Создание факультета",
  editTitle: "Редактирование факультета",
  createdToast: "Факультет создан",
  updatedToast: "Изменения сохранены",
  deletedToast: "Факультет удалён",
  deleteTitle: "Удалить факультет?",
  deleteText: (r) => (
    <>
      Факультет <b className="text-ink">{r.name}</b> будет удалён. Если у него
      есть кафедры или деканы, система не позволит удалить его.
    </>
  ),
  emptyTitle: "Факультеты не найдены",
  columns: [
    { key: "name", header: "Название", render: (r) => strong(r.name) },
    {
      key: "short_name",
      header: "Сокращение",
      render: (r) => <Badge tone="role">{r.short_name}</Badge>,
    },
    {
      key: "departments_count",
      header: "Кафедр",
      render: (r) => mono(r.departments_count),
    },
  ],
  fields: [
    {
      key: "name",
      label: "Название",
      kind: "text",
      placeholder: "Например, Факультет компьютерного проектирования",
    },
    {
      key: "short_name",
      label: "Сокращение",
      kind: "text",
      placeholder: "Например, ФКП",
    },
  ],
};

const departments: CrudConfig<DepartmentRow> = {
  endpoint: "/departments",
  icon: Building2,
  createLabel: "Добавить кафедру",
  createTitle: "Создание кафедры",
  editTitle: "Редактирование кафедры",
  createdToast: "Кафедра создана",
  updatedToast: "Изменения сохранены",
  deletedToast: "Кафедра удалена",
  deleteTitle: "Удалить кафедру?",
  deleteText: (r) => (
    <>
      Кафедра <b className="text-ink">{r.name}</b> будет удалена. Если к ней
      привязаны преподаватели или дисциплины, система не позволит удалить её.
    </>
  ),
  emptyTitle: "Кафедры не найдены",
  searchPlaceholder: "Поиск по названию кафедры...",
  filters: [
    {
      key: "faculty_id",
      allLabel: "Все факультеты",
      source: {
        endpoint: "/faculties",
        label: (f: { short_name: string }) => f.short_name,
      },
    },
  ],
  defaultSort: { key: "name", dir: "asc" },
  columns: [
    {
      key: "name",
      header: "Название",
      sortable: true,
      render: (r) => strong(r.name),
    },
    {
      key: "short_name",
      header: "Сокращение",
      sortable: true,
      render: (r) => <Badge tone="role">{r.short_name}</Badge>,
    },
    {
      key: "faculty",
      header: "Факультет",
      render: (r) => (
        <Badge tone="neutral">{r.faculty?.short_name ?? "—"}</Badge>
      ),
    },
    {
      key: "teachers_count",
      header: "Преподавателей",
      render: (r) => mono(r.teachers_count),
    },
  ],
  fields: [
    {
      key: "faculty_id",
      label: "Факультет",
      kind: "select",
      placeholder: "Выберите факультет...",
      source: facultySource,
    },
    {
      key: "name",
      label: "Название",
      kind: "text",
      placeholder: "Например, Проектирования информационно-компьютерных систем",
    },
    {
      key: "short_name",
      label: "Сокращение",
      kind: "text",
      placeholder: "Например, ПИКС",
      hint: "Должно быть уникальным в пределах факультета",
    },
  ],
};

const groups: CrudConfig<GroupRow> = {
  endpoint: "/groups",
  icon: UsersRound,
  createLabel: "Добавить группу",
  createTitle: "Создание группы",
  editTitle: "Редактирование группы",
  createdToast: "Группа создана",
  updatedToast: "Изменения сохранены",
  deletedToast: "Группа удалена",
  deleteTitle: "Удалить группу?",
  deleteText: (r) => (
    <>
      Группа <b className="text-ink">{r.name}</b> будет удалена. Если в ней есть
      студенты или учебные планы, система не позволит удалить её.
    </>
  ),
  emptyTitle: "Группы не найдены",
  searchPlaceholder: "Поиск по номеру группы...",
  filters: [
    {
      key: "faculty_id",
      allLabel: "Все факультеты",
      source: {
        endpoint: "/faculties",
        label: (f: { short_name: string }) => f.short_name,
      },
    },
    {
      key: "course",
      allLabel: "Все курсы",
      options: [1, 2, 3, 4, 5, 6].map((c) => ({
        value: String(c),
        label: `${c} курс`,
      })),
    },
  ],
  columns: [
    {
      key: "name",
      header: "Группа",
      render: (r) => (
        <span className="font-mono text-sm font-semibold text-ink">
          {r.name}
        </span>
      ),
    },
    {
      key: "faculty",
      header: "Факультет",
      render: (r) => (
        <Badge tone="neutral">{r.faculty?.short_name ?? "—"}</Badge>
      ),
    },
    {
      key: "enrollment_year",
      header: "Год поступления",
      render: (r) => mono(r.enrollment_year),
    },
    {
      key: "current_course",
      header: "Курс",
      render: (r) => <Badge tone="role">{r.current_course} курс</Badge>,
    },
    {
      key: "students_count",
      header: "Студентов",
      render: (r) => mono(r.students_count),
    },
  ],
  fields: [
    {
      key: "faculty_id",
      label: "Факультет",
      kind: "select",
      placeholder: "Выберите факультет...",
      source: facultySource,
    },
    {
      key: "name",
      label: "Номер группы",
      kind: "text",
      mono: true,
      placeholder: "514371",
    },
    {
      key: "enrollment_year",
      label: "Год поступления",
      kind: "number",
      mono: true,
      placeholder: "2023",
      hint: "Курс рассчитывается автоматически по году поступления",
    },
  ],
};

const disciplines: CrudConfig<DisciplineRow> = {
  endpoint: "/disciplines",
  icon: BookOpen,
  createLabel: "Добавить дисциплину",
  createTitle: "Создание дисциплины",
  editTitle: "Редактирование дисциплины",
  createdToast: "Дисциплина создана",
  updatedToast: "Изменения сохранены",
  deletedToast: "Дисциплина удалена",
  deleteTitle: "Удалить дисциплину?",
  deleteText: (r) => (
    <>
      Дисциплина <b className="text-ink">{r.name}</b> будет удалена. Если она
      используется в учебных планах, система не позволит удалить её.
    </>
  ),
  emptyTitle: "Дисциплины не найдены",
  searchPlaceholder: "Поиск по названию или коду...",
  filters: [
    {
      key: "faculty_id",
      allLabel: "Все факультеты",
      source: {
        endpoint: "/faculties",
        label: (f: { short_name: string }) => f.short_name,
      },
    },
    {
      key: "department_id",
      allLabel: "Все кафедры",
      source: {
        endpoint: "/departments",
        label: (d: { short_name: string }) => d.short_name,
      },
    },
  ],
  defaultSort: { key: "name", dir: "asc" },
  columns: [
    {
      key: "name",
      header: "Название",
      sortable: true,
      render: (r) => strong(r.name),
    },
    {
      key: "code",
      header: "Код",
      sortable: true,
      render: (r) => (
        <Badge tone="role">
          <span className="font-mono">{r.code}</span>
        </Badge>
      ),
    },
    {
      key: "department",
      header: "Кафедра",
      render: (r) => (
        <Badge tone="neutral">{r.department?.short_name ?? "—"}</Badge>
      ),
    },
  ],
  fields: [
    {
      key: "department_id",
      label: "Кафедра",
      kind: "select",
      placeholder: "Выберите кафедру...",
      source: departmentSource,
    },
    {
      key: "name",
      label: "Название",
      kind: "text",
      placeholder:
        "Например, Разработка программных приложений для бизнес-анализа",
    },
    {
      key: "code",
      label: "Код",
      kind: "text",
      mono: true,
      placeholder: "РППБА",
    },
  ],
};

const workTypes: CrudConfig<WorkTypeRow> = {
  endpoint: "/work-types",
  icon: ClipboardList,
  createLabel: "Добавить вид работы",
  createTitle: "Создание вида работы",
  editTitle: "Редактирование вида работы",
  createdToast: "Вид работы создан",
  updatedToast: "Изменения сохранены",
  deletedToast: "Вид работы удалён",
  deleteTitle: "Удалить вид работы?",
  deleteText: (r) => (
    <>
      Вид работы <b className="text-ink">{r.name}</b> будет удалён. Если по нему
      есть веса или оценки, система не позволит удалить его.
    </>
  ),
  emptyTitle: "Виды работ не найдены",
  searchPlaceholder: "Поиск по названию или коду...",
  defaultSort: { key: "name", dir: "asc" },
  columns: [
    {
      key: "name",
      header: "Название",
      sortable: true,
      render: (r) => strong(r.name),
    },
    {
      key: "code",
      header: "Код",
      sortable: true,
      render: (r) => (
        <Badge tone="role">
          <span className="font-mono">{r.code}</span>
        </Badge>
      ),
    },
  ],
  fields: [
    {
      key: "name",
      label: "Название",
      kind: "text",
      placeholder: "Например, Лабораторная работа",
    },
    {
      key: "code",
      label: "Код",
      kind: "text",
      mono: true,
      placeholder: "LAB",
      hint: "Короткий уникальный код латиницей",
    },
  ],
};

const TABS = [
  { id: "faculties", label: "Факультеты" },
  { id: "departments", label: "Кафедры" },
  { id: "groups", label: "Группы" },
  { id: "disciplines", label: "Дисциплины" },
  { id: "work-types", label: "Виды работ" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default function ReferencePage() {
  const [tab, setTab] = useState<TabId>("faculties");
  return (
    <>
      <PageHeader
        title="Справочники"
        description="Факультеты, кафедры, группы, дисциплины и виды работ"
      />
      <div className="mb-5">
        <Tabs tabs={[...TABS]} value={tab} onChange={setTab} />
      </div>
      {tab === "faculties" && <CrudTab key="faculties" config={faculties} />}
      {tab === "departments" && (
        <CrudTab key="departments" config={departments} />
      )}
      {tab === "groups" && <CrudTab key="groups" config={groups} />}
      {tab === "disciplines" && (
        <CrudTab key="disciplines" config={disciplines} />
      )}
      {tab === "work-types" && <CrudTab key="work-types" config={workTypes} />}
    </>
  );
}
