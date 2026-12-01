"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { FormField, Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Overlay";
import { Skeleton } from "@/components/ui/Skeleton";
import { ApiError, api } from "@/lib/api";
import type {
  Department,
  Faculty,
  Group,
  Paginated,
  RoleCode,
} from "@/lib/types";
import {
  ROLE_OPTIONS,
  STUDENT_STATUSES,
  type Credentials,
  type UserRow,
} from "@/lib/users";

interface Props {
  open: boolean;
  onClose: () => void;
  /** null — создание, иначе редактирование */
  editing: UserRow | null;
  onSaved: (result: {
    credentials?: Credentials;
    fullName: string;
    roleCode: RoleCode;
    created: boolean;
  }) => void;
}

interface FormState {
  role: RoleCode | "";
  last_name: string;
  first_name: string;
  middle_name: string;
  login: string;
  group_id: string;
  record_book_number: string;
  status: string;
  department_id: string;
  faculty_id: string;
}

const EMPTY: FormState = {
  role: "",
  last_name: "",
  first_name: "",
  middle_name: "",
  login: "",
  group_id: "",
  record_book_number: "",
  status: "active",
  department_id: "",
  faculty_id: "",
};

const BASE: Record<RoleCode, string> = {
  admin: "/users",
  student: "/students",
  teacher: "/teachers",
  dean: "/dean-employees",
};

const REQUIRED = "Поле обязательно для заполнения.";

export function UserFormModal({ open, onClose, editing, onSaved }: Props) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  const [groups, setGroups] = useState<Group[] | null>(null);
  const [departments, setDepartments] = useState<Department[] | null>(null);
  const [faculties, setFaculties] = useState<Faculty[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  // Сброс формы и подгрузка данных для редактирования
  useEffect(() => {
    if (!open) return;
    setErrors({});
    setBanner(null);
    setLoading(false);
    if (!editing) {
      setForm(EMPTY);
      return;
    }

    setForm({
      ...EMPTY,
      role: editing.role.code,
      last_name: editing.last_name,
      first_name: editing.first_name,
      middle_name: editing.middle_name ?? "",
      login: editing.login,
    });
    if (editing.role.code === "admin" || !editing.profile_id) return;

    setDetailLoading(true);
    type Detail = {
      group_id?: number;
      record_book_number?: string;
      status?: string;
      department_id?: number;
      faculty_id?: number;
      faculty?: { id: number };
    };
    api<{ data: Detail }>(`${BASE[editing.role.code]}/${editing.profile_id}`)
      .then(({ data }) =>
        setForm((f) => ({
          ...f,
          group_id: data.group_id ? String(data.group_id) : "",
          record_book_number: data.record_book_number ?? "",
          status: data.status ?? "active",
          department_id: data.department_id ? String(data.department_id) : "",
          faculty_id: String(data.faculty_id ?? data.faculty?.id ?? ""),
        })),
      )
      .catch((e) =>
        setBanner(
          e instanceof ApiError
            ? e.message
            : "Не удалось загрузить данные пользователя.",
        ),
      )
      .finally(() => setDetailLoading(false));
  }, [open, editing]);

  // Справочники подгружаем по выбранной роли
  useEffect(() => {
    if (!open) return;
    const fail = (e: unknown) =>
      setListError(
        e instanceof ApiError ? e.message : "Не удалось загрузить справочник.",
      );
    if (form.role === "student" && !groups)
      api<Paginated<Group>>("/groups", { query: { per_page: 100 } })
        .then((r) => setGroups(r.data))
        .catch(fail);
    if (form.role === "teacher" && !departments)
      api<Paginated<Department>>("/departments", { query: { per_page: 100 } })
        .then((r) => setDepartments(r.data))
        .catch(fail);
    if (form.role === "dean" && !faculties)
      api<Paginated<Faculty>>("/faculties", { query: { per_page: 100 } })
        .then((r) => setFaculties(r.data))
        .catch(fail);
  }, [open, form.role, groups, departments, faculties]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!form.role) local.role = REQUIRED;
    if (!form.last_name.trim()) local.last_name = REQUIRED;
    if (!form.first_name.trim()) local.first_name = REQUIRED;
    if (form.role === "student") {
      if (!form.group_id) local.group_id = REQUIRED;
      if (!form.record_book_number.trim()) local.record_book_number = REQUIRED;
    }
    if (form.role === "teacher" && !form.department_id)
      local.department_id = REQUIRED;
    if (form.role === "dean" && !form.faculty_id) local.faculty_id = REQUIRED;
    setErrors(local);
    setBanner(null);
    if (Object.keys(local).length || !form.role) return;

    const role = form.role;
    const body: Record<string, unknown> = {
      last_name: form.last_name.trim(),
      first_name: form.first_name.trim(),
      middle_name: form.middle_name.trim() || null,
    };
    if (role === "student") {
      body.group_id = Number(form.group_id);
      body.record_book_number = form.record_book_number.trim();
      body.status = form.status;
    }
    if (role === "teacher") body.department_id = Number(form.department_id);
    if (role === "dean") body.faculty_id = Number(form.faculty_id);
    if (role === "admin" && !editing && form.login.trim())
      body.login = form.login.trim();

    const id = editing
      ? role === "admin"
        ? editing.id
        : editing.profile_id
      : null;
    const path = editing ? `${BASE[role]}/${id}` : BASE[role];

    setLoading(true);
    try {
      const res = await api<{ credentials?: Credentials }>(path, {
        method: editing ? "PATCH" : "POST",
        body,
      });
      onSaved({
        credentials: res.credentials,
        fullName: [form.last_name, form.first_name, form.middle_name]
          .map((s) => s.trim())
          .filter(Boolean)
          .join(" "),
        roleCode: role,
        created: !editing,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 422 && err.errors) {
        const mapped: Record<string, string> = {};
        for (const [k, v] of Object.entries(err.errors)) mapped[k] = v[0];
        setErrors(mapped);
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

  const isEdit = !!editing;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Редактирование пользователя" : "Создание пользователя"}
      width={560}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Отмена
          </Button>
          <Button
            type="submit"
            form="user-form"
            loading={loading}
            disabled={detailLoading}
          >
            Сохранить
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={submit} noValidate className="space-y-4">
        {banner && (
          <div
            role="alert"
            className="rounded-ctl border border-[#F7C6CE] bg-danger-bg px-4 py-3 text-sm text-danger-fg"
          >
            {banner}
          </div>
        )}

        <FormField label="Роль" htmlFor="u-role" error={errors.role}>
          <Select
            id="u-role"
            value={form.role}
            disabled={isEdit}
            invalid={!!errors.role}
            onChange={(e) => set("role", e.target.value as RoleCode)}
          >
            <option value="" disabled>
              Выберите роль...
            </option>
            {ROLE_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </Select>
        </FormField>

        {detailLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Фамилия"
                htmlFor="u-last"
                error={errors.last_name}
              >
                <Input
                  id="u-last"
                  value={form.last_name}
                  invalid={!!errors.last_name}
                  placeholder="Введите фамилию"
                  onChange={(e) => set("last_name", e.target.value)}
                />
              </FormField>
              <FormField
                label="Имя"
                htmlFor="u-first"
                error={errors.first_name}
              >
                <Input
                  id="u-first"
                  value={form.first_name}
                  invalid={!!errors.first_name}
                  placeholder="Введите имя"
                  onChange={(e) => set("first_name", e.target.value)}
                />
              </FormField>
            </div>
            <FormField
              label="Отчество"
              htmlFor="u-middle"
              error={errors.middle_name}
              hint="Необязательно"
            >
              <Input
                id="u-middle"
                value={form.middle_name}
                invalid={!!errors.middle_name}
                placeholder="Введите отчество"
                onChange={(e) => set("middle_name", e.target.value)}
              />
            </FormField>

            {form.role === "student" && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label="Группа"
                    htmlFor="u-group"
                    error={errors.group_id}
                  >
                    <Select
                      id="u-group"
                      value={form.group_id}
                      invalid={!!errors.group_id}
                      onChange={(e) => set("group_id", e.target.value)}
                    >
                      <option value="" disabled>
                        {groups ? "Выберите группу..." : "Загрузка..."}
                      </option>
                      {groups?.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                  <FormField
                    label="Номер зачётной книжки"
                    htmlFor="u-book"
                    error={errors.record_book_number}
                  >
                    <Input
                      id="u-book"
                      mono
                      value={form.record_book_number}
                      invalid={!!errors.record_book_number}
                      placeholder="100001"
                      onChange={(e) =>
                        set("record_book_number", e.target.value)
                      }
                    />
                  </FormField>
                </div>
                <FormField
                  label="Статус студента"
                  htmlFor="u-status"
                  error={errors.status}
                >
                  <Select
                    id="u-status"
                    value={form.status}
                    invalid={!!errors.status}
                    onChange={(e) => set("status", e.target.value)}
                  >
                    {STUDENT_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </>
            )}

            {form.role === "teacher" && (
              <FormField
                label="Кафедра"
                htmlFor="u-dep"
                error={errors.department_id}
              >
                <Select
                  id="u-dep"
                  value={form.department_id}
                  invalid={!!errors.department_id}
                  onChange={(e) => set("department_id", e.target.value)}
                >
                  <option value="" disabled>
                    {departments ? "Выберите кафедру..." : "Загрузка..."}
                  </option>
                  {departments?.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.short_name} — {d.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            )}

            {form.role === "dean" && (
              <FormField
                label="Факультет"
                htmlFor="u-fac"
                error={errors.faculty_id}
              >
                <Select
                  id="u-fac"
                  value={form.faculty_id}
                  invalid={!!errors.faculty_id}
                  onChange={(e) => set("faculty_id", e.target.value)}
                >
                  <option value="" disabled>
                    {faculties ? "Выберите факультет..." : "Загрузка..."}
                  </option>
                  {faculties?.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.short_name} — {f.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            )}

            {form.role === "admin" && !isEdit && (
              <FormField
                label="Логин"
                htmlFor="u-login"
                error={errors.login}
                hint="Необязательно: если не указать, логин сформируется автоматически"
              >
                <Input
                  id="u-login"
                  mono
                  value={form.login}
                  invalid={!!errors.login}
                  placeholder="Придумайте логин"
                  onChange={(e) => set("login", e.target.value)}
                />
              </FormField>
            )}

            {isEdit && (
              <FormField label="Логин" hint="Логин изменить нельзя">
                <Input mono value={form.login} disabled readOnly />
              </FormField>
            )}

            {listError && (
              <p className="text-[13px] text-danger">{listError}</p>
            )}
          </>
        )}
      </form>
    </Modal>
  );
}
