"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { FormField, Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Overlay";
import { ApiError, api } from "@/lib/api";
import type { Period } from "@/lib/types";
import {
  fmtWeight,
  parseWeight,
  type Weight,
  type WeightLevel,
} from "@/lib/weights";

export interface WeightRequest {
  level: WeightLevel;
  module?: { id: number; name: string };
  editing?: Weight;
}
interface WorkType {
  id: number;
  name: string;
  code: string;
}

interface Props {
  request: WeightRequest | null;
  onClose: () => void;
  period: Period;
  curriculumId: number;
  workTypes: WorkType[];
  /** виды работ, для которых вес в этом модуле уже задан */
  usedWorkTypeIds: number[];
  onSaved: () => void;
}

const REQUIRED = "Поле обязательно для заполнения.";

export function WeightFormModal({
  request,
  onClose,
  period,
  curriculumId,
  workTypes,
  usedWorkTypeIds,
  onSaved,
}: Props) {
  const [workType, setWorkType] = useState("");
  const [value, setValue] = useState("");
  const [deadline, setDeadline] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!request) return;
    const w = request.editing;
    setWorkType(w?.work_type_id ? String(w.work_type_id) : "");
    setValue(w ? fmtWeight(w.weight_value) : "");
    setDeadline(w?.deadline_date ? w.deadline_date.slice(0, 10) : "");
    setErrors({});
    setBanner(null);
    setLoading(false);
  }, [request]);

  if (!request) return null;
  const { level, module, editing } = request;

  const title =
    level === "discipline"
      ? "Вес дисциплины"
      : level === "module"
        ? `Вес модуля · ${module?.name ?? ""}`
        : editing
          ? `Вес вида работы · ${module?.name ?? ""}`
          : `Новый вид работы · ${module?.name ?? ""}`;

  const clear = (key: string) => setErrors((e) => ({ ...e, [key]: "" }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    const n = parseWeight(value);
    if (n === null)
      local.weight_value = value.trim()
        ? "Введите число, например 0.6."
        : REQUIRED;
    else if (n <= 0 || n > 1)
      local.weight_value = "Вес должен быть больше 0 и не больше 1.";
    if (level === "work" && !editing && !workType)
      local.work_type_id = REQUIRED;
    setErrors(local);
    setBanner(null);
    if (Object.keys(local).length || n === null) return;

    setLoading(true);
    try {
      if (editing) {
        const body: Record<string, unknown> = { weight_value: n };
        if (level === "work") body.deadline_date = deadline || null;
        await api(`/weights/${editing.id}`, { method: "PATCH", body });
      } else {
        const body: Record<string, unknown> = {
          period_id: period.id,
          curriculum_id: curriculumId,
          level,
          weight_value: n,
        };
        if (level !== "discipline") body.module_id = module?.id;
        if (level === "work") {
          body.work_type_id = Number(workType);
          if (deadline) body.deadline_date = deadline;
        }
        await api("/weights", { method: "POST", body });
      }
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.status === 422 && err.errors) {
        const mapped: Record<string, string> = {};
        for (const [k, v] of Object.entries(err.errors)) mapped[k] = v[0];
        setErrors(mapped);
        if (
          !["weight_value", "work_type_id", "deadline_date"].some(
            (k) => mapped[k],
          )
        )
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

  const availableTypes = workTypes.filter(
    (t) => !usedWorkTypeIds.includes(t.id) || t.id === editing?.work_type_id,
  );

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      width={480}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Отмена
          </Button>
          <Button type="submit" form="weight-form" loading={loading}>
            Сохранить
          </Button>
        </>
      }
    >
      <form id="weight-form" onSubmit={submit} noValidate className="space-y-4">
        {banner && (
          <div
            role="alert"
            className="rounded-ctl border border-[#F7C6CE] bg-danger-bg px-4 py-3 text-sm text-danger-fg"
          >
            {banner}
          </div>
        )}

        {level === "work" && (
          <FormField
            label="Вид работы"
            htmlFor="w-type"
            error={errors.work_type_id}
          >
            <Select
              id="w-type"
              value={workType}
              disabled={!!editing}
              invalid={!!errors.work_type_id}
              onChange={(e) => {
                setWorkType(e.target.value);
                clear("work_type_id");
              }}
            >
              <option value="" disabled>
                Выберите вид работы...
              </option>
              {availableTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.code})
                </option>
              ))}
            </Select>
          </FormField>
        )}

        <FormField
          label="Вес"
          htmlFor="w-value"
          error={errors.weight_value}
          hint={
            level === "discipline"
              ? "Число от 0 до 1, например 0.5"
              : "Число от 0 до 1, например 0.6. Сумма весов должна быть равна 1"
          }
        >
          <Input
            id="w-value"
            mono
            inputMode="decimal"
            value={value}
            invalid={!!errors.weight_value}
            placeholder="0.6"
            onChange={(e) => {
              setValue(e.target.value);
              clear("weight_value");
            }}
          />
        </FormField>

        {level === "work" && (
          <FormField
            label="Срок сдачи"
            htmlFor="w-deadline"
            error={errors.deadline_date}
            hint="Необязательно. После срока оценка уменьшается по неделям просрочки"
          >
            <Input
              id="w-deadline"
              type="date"
              mono
              min={period.start_date.slice(0, 10)}
              max={period.end_date.slice(0, 10)}
              value={deadline}
              invalid={!!errors.deadline_date}
              onChange={(e) => {
                setDeadline(e.target.value);
                clear("deadline_date");
              }}
            />
          </FormField>
        )}
      </form>
    </Modal>
  );
}
