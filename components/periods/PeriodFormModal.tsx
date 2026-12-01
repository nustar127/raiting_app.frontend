"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox, FormField, Input, Select } from "@/components/ui/Field";
import { ConfirmDialog, Modal } from "@/components/ui/Overlay";
import { useToast } from "@/components/ui/Toast";
import { ApiError, api } from "@/lib/api";
import type { Period } from "@/lib/types";

interface Props {
  open: boolean;
  onClose: () => void;
  /** null — создание, иначе редактирование (только закрытый период) */
  editing: Period | null;
  onSaved: (created: boolean) => void;
}

interface Form {
  name: string;
  academic_year: string;
  semester: string;
  start_date: string;
  end_date: string;
  courses: number[];
  open_now: boolean;
}

const EMPTY: Form = {
  name: "",
  academic_year: "",
  semester: "",
  start_date: "",
  end_date: "",
  courses: [],
  open_now: false,
};
const REQUIRED = "Поле обязательно для заполнения.";
const FIELDS = [
  "name",
  "academic_year",
  "semester",
  "start_date",
  "end_date",
  "courses",
];

export function PeriodFormModal({ open, onClose, editing, onSaved }: Props) {
  const toast = useToast();
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [overlap, setOverlap] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setBanner(null);
    setOverlap(null);
    setLoading(false);
    setForm(
      editing
        ? {
            name: editing.name,
            academic_year: String(editing.academic_year),
            semester: String(editing.semester),
            start_date: editing.start_date.slice(0, 10),
            end_date: editing.end_date.slice(0, 10),
            courses: [...editing.courses],
            open_now: false,
          }
        : EMPTY,
    );
  }, [open, editing]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const toggleCourse = (n: number, on: boolean) =>
    set(
      "courses",
      on ? [...form.courses, n].sort() : form.courses.filter((c) => c !== n),
    );

  function validate() {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = REQUIRED;
    const year = Number(form.academic_year);
    if (!form.academic_year) e.academic_year = REQUIRED;
    else if (!Number.isInteger(year) || year < 2000 || year > 2100)
      e.academic_year = "Введите год, например 2026.";
    if (!form.semester) e.semester = REQUIRED;
    if (!form.start_date) e.start_date = REQUIRED;
    if (!form.end_date) e.end_date = REQUIRED;
    else if (form.start_date && form.end_date < form.start_date)
      e.end_date = "Дата окончания не может быть раньше даты начала.";
    if (form.courses.length === 0) e.courses = "Выберите хотя бы один курс.";
    return e;
  }

  async function save(force = false) {
    const local = validate();
    setErrors(local);
    setBanner(null);
    if (Object.keys(local).length) return;

    const body: Record<string, unknown> = {
      name: form.name.trim(),
      academic_year: Number(form.academic_year),
      semester: Number(form.semester),
      start_date: form.start_date,
      end_date: form.end_date,
      courses: form.courses,
    };
    if (force) body.force = true;

    setLoading(true);
    try {
      const res = await api<{ data: Period }>(
        editing ? `/periods/${editing.id}` : "/periods",
        {
          method: editing ? "PATCH" : "POST",
          body,
        },
      );
      if (!editing && form.open_now) {
        try {
          await api(`/periods/${res.data.id}/open`, { method: "POST" });
        } catch (e) {
          toast({
            type: "error",
            title: "Период создан, но не открыт",
            text: e instanceof ApiError ? e.message : undefined,
          });
        }
      }
      onSaved(!editing);
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 409 &&
        err.code === "period_overlap"
      ) {
        setOverlap(err.message);
      } else if (err instanceof ApiError && err.status === 422 && err.errors) {
        const mapped: Record<string, string> = {};
        for (const [k, v] of Object.entries(err.errors)) mapped[k] = v[0];
        setErrors(mapped);
        if (!Object.keys(mapped).some((k) => FIELDS.includes(k)))
          setBanner(err.message);
      } else {
        setBanner(
          err instanceof ApiError
            ? err.message
            : "Не удалось сохранить. Попробуйте ещё раз.",
        );
      }
    } finally {
      setLoading(false);
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={editing ? "Редактирование периода" : "Создание периода"}
        width={560}
        footer={
          <>
            <Button variant="outline" onClick={onClose}>
              Отмена
            </Button>
            <Button type="submit" form="period-form" loading={loading}>
              Сохранить
            </Button>
          </>
        }
      >
        <form
          id="period-form"
          onSubmit={submit}
          noValidate
          className="space-y-4"
        >
          {banner && (
            <div
              role="alert"
              className="rounded-ctl border border-[#F7C6CE] bg-danger-bg px-4 py-3 text-sm text-danger-fg"
            >
              {banner}
            </div>
          )}

          <FormField
            label="Название периода"
            htmlFor="p-name"
            error={errors.name}
          >
            <Input
              id="p-name"
              value={form.name}
              invalid={!!errors.name}
              placeholder="Например, Осенний семестр 2026/2027"
              onChange={(e) => set("name", e.target.value)}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Учебный год"
              htmlFor="p-year"
              error={errors.academic_year}
              hint="Год начала, например 2026"
            >
              <Input
                id="p-year"
                type="number"
                mono
                value={form.academic_year}
                invalid={!!errors.academic_year}
                placeholder="2026"
                onChange={(e) => set("academic_year", e.target.value)}
              />
            </FormField>
            <FormField label="Семестр" htmlFor="p-sem" error={errors.semester}>
              <Select
                id="p-sem"
                value={form.semester}
                invalid={!!errors.semester}
                onChange={(e) => set("semester", e.target.value)}
              >
                <option value="" disabled>
                  Выберите семестр...
                </option>
                <option value="1">1 семестр (осенний)</option>
                <option value="2">2 семестр (весенний)</option>
              </Select>
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Дата начала"
              htmlFor="p-start"
              error={errors.start_date}
            >
              <Input
                id="p-start"
                type="date"
                mono
                value={form.start_date}
                invalid={!!errors.start_date}
                onChange={(e) => set("start_date", e.target.value)}
              />
            </FormField>
            <FormField
              label="Дата окончания"
              htmlFor="p-end"
              error={errors.end_date}
            >
              <Input
                id="p-end"
                type="date"
                mono
                value={form.end_date}
                invalid={!!errors.end_date}
                onChange={(e) => set("end_date", e.target.value)}
              />
            </FormField>
          </div>

          <FormField
            label="Курсы, для которых период активен"
            error={errors.courses}
            hint="Преподаватели смогут вносить оценки только студентам выбранных курсов"
          >
            <div className="grid grid-cols-3 gap-x-4 gap-y-3 rounded-ctl border border-line p-4">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <Checkbox
                  key={n}
                  checked={form.courses.includes(n)}
                  onChange={(v) => toggleCourse(n, v)}
                  label={`${n} курс`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                set(
                  "courses",
                  form.courses.length === 6 ? [] : [1, 2, 3, 4, 5, 6],
                )
              }
              className="mt-2 text-[13px] font-semibold text-primary hover:underline"
            >
              {form.courses.length === 6 ? "Снять выбор" : "Выбрать все курсы"}
            </button>
          </FormField>

          {!editing && (
            <Checkbox
              checked={form.open_now}
              onChange={(v) => set("open_now", v)}
              label="Открыть период сразу после создания"
            />
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={!!overlap}
        onClose={() => setOverlap(null)}
        onConfirm={() => {
          setOverlap(null);
          save(true);
        }}
        title="Периоды пересекаются"
        confirmLabel="Всё равно создать"
        text={<>{overlap} Создать период несмотря на пересечение?</>}
      />
    </>
  );
}
