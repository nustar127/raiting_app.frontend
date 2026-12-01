"use client";
import { Pencil, Plus, Search, Trash2, type LucideIcon } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  DataTable,
  Toolbar,
  type Column,
  type SortState,
} from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField, Input, Select } from "@/components/ui/Field";
import { ConfirmDialog, Modal } from "@/components/ui/Overlay";
import { useToast } from "@/components/ui/Toast";
import { Tooltip } from "@/components/ui/Tooltip";
import { ApiError, api } from "@/lib/api";
import type { Paginated } from "@/lib/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Obj = any;

export interface Option {
  value: string;
  label: string;
}
export interface OptionSource {
  endpoint: string;
  label: (o: Obj) => string;
}

export interface FieldDef {
  key: string;
  label: string;
  kind: "text" | "number" | "select";
  placeholder?: string;
  hint?: string;
  mono?: boolean;
  source?: OptionSource; // для select: откуда грузить варианты
}

export interface FilterDef {
  key: string;
  allLabel: string;
  source?: OptionSource;
  options?: Option[];
}

export interface CrudConfig<T extends { id: number }> {
  endpoint: string;
  icon: LucideIcon;
  createLabel: string;
  createTitle: string;
  editTitle: string;
  createdToast: string;
  updatedToast: string;
  deletedToast: string;
  deleteTitle: string;
  deleteText: (row: T) => ReactNode;
  emptyTitle: string;
  searchPlaceholder?: string; // нет значения — поиска нет
  filters?: FilterDef[];
  columns: Column<T>[];
  fields: FieldDef[];
  defaultSort?: SortState;
  noEdit?: boolean;
}

const REQUIRED = "Поле обязательно для заполнения.";

function useOptions(source: OptionSource | undefined) {
  const [options, setOptions] = useState<Option[] | null>(null);
  useEffect(() => {
    if (!source) return;
    let cancelled = false;
    api<Paginated<Obj>>(source.endpoint, { query: { per_page: 100 } })
      .then((r) => {
        if (!cancelled)
          setOptions(
            r.data.map((o) => ({
              value: String(o.id),
              label: source.label(o),
            })),
          );
      })
      .catch(() => {
        if (!cancelled) setOptions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [source]);
  return options;
}

function FilterSelect({
  def,
  value,
  onChange,
}: {
  def: FilterDef;
  value: string;
  onChange: (v: string) => void;
}) {
  const loaded = useOptions(def.source);
  const options = def.options ?? loaded ?? [];
  return (
    <div className="w-full sm:w-56">
      <Select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={def.allLabel}
      >
        <option value="">{def.allLabel}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    </div>
  );
}

function FormSelect({
  field,
  value,
  error,
  onChange,
}: {
  field: FieldDef;
  value: string;
  error?: string;
  onChange: (v: string) => void;
}) {
  const options = useOptions(field.source);
  return (
    <FormField
      label={field.label}
      htmlFor={`f-${field.key}`}
      error={error}
      hint={field.hint}
    >
      <Select
        id={`f-${field.key}`}
        value={value}
        invalid={!!error}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="" disabled>
          {options
            ? (field.placeholder ?? "Выберите значение...")
            : "Загрузка..."}
        </option>
        {options?.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    </FormField>
  );
}

function EntityForm<T extends { id: number }>({
  open,
  onClose,
  config,
  editing,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  config: CrudConfig<T>;
  editing: T | null;
  onSaved: (created: boolean) => void;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const init: Record<string, string> = {};
    for (const f of config.fields) {
      const v = editing ? (editing as Obj)[f.key] : "";
      init[f.key] = v == null ? "" : String(v);
    }
    setValues(init);
    setErrors({});
    setBanner(null);
    setLoading(false);
  }, [open, editing, config.fields]);

  const set = (key: string, v: string) => {
    setValues((s) => ({ ...s, [key]: v }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    for (const f of config.fields) {
      const v = (values[f.key] ?? "").trim();
      if (!v) local[f.key] = REQUIRED;
      else if (f.kind === "number" && !Number.isInteger(Number(v)))
        local[f.key] = "Введите целое число.";
    }
    setErrors(local);
    setBanner(null);
    if (Object.keys(local).length) return;

    const body: Record<string, unknown> = {};
    for (const f of config.fields) {
      const v = values[f.key].trim();
      body[f.key] = f.kind === "text" ? v : Number(v);
    }

    setLoading(true);
    try {
      await api(
        editing ? `${config.endpoint}/${editing.id}` : config.endpoint,
        { method: editing ? "PATCH" : "POST", body },
      );
      onSaved(!editing);
    } catch (err) {
      if (err instanceof ApiError && err.status === 422 && err.errors) {
        const mapped: Record<string, string> = {};
        for (const [k, v] of Object.entries(err.errors)) mapped[k] = v[0];
        setErrors(mapped);
        if (
          !Object.keys(mapped).some((k) =>
            config.fields.some((f) => f.key === k),
          )
        )
          setBanner(err.message);
      } else
        setBanner(
          err instanceof ApiError
            ? err.message
            : "Не удалось сохранить. Попробуйте ещё раз.",
        );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? config.editTitle : config.createTitle}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Отмена
          </Button>
          <Button type="submit" form="crud-form" loading={loading}>
            Сохранить
          </Button>
        </>
      }
    >
      <form id="crud-form" onSubmit={submit} noValidate className="space-y-4">
        {banner && (
          <div
            role="alert"
            className="rounded-ctl border border-[#F7C6CE] bg-danger-bg px-4 py-3 text-sm text-danger-fg"
          >
            {banner}
          </div>
        )}
        {config.fields.map((f) =>
          f.kind === "select" ? (
            <FormSelect
              key={f.key}
              field={f}
              value={values[f.key] ?? ""}
              error={errors[f.key]}
              onChange={(v) => set(f.key, v)}
            />
          ) : (
            <FormField
              key={f.key}
              label={f.label}
              htmlFor={`f-${f.key}`}
              error={errors[f.key]}
              hint={f.hint}
            >
              <Input
                id={`f-${f.key}`}
                type={f.kind === "number" ? "number" : "text"}
                mono={f.mono}
                value={values[f.key] ?? ""}
                invalid={!!errors[f.key]}
                placeholder={f.placeholder}
                onChange={(e) => set(f.key, e.target.value)}
              />
            </FormField>
          ),
        )}
      </form>
    </Modal>
  );
}

export function CrudTab<T extends { id: number }>({
  config,
}: {
  config: CrudConfig<T>;
}) {
  const toast = useToast();
  const [data, setData] = useState<Paginated<T> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<SortState | null>(
    config.defaultSort ?? null,
  );
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [target, setTarget] = useState<T | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const seq = useRef(0);
  const load = useCallback(async () => {
    const id = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const res = await api<Paginated<T>>(config.endpoint, {
        query: {
          search: query,
          ...filters,
          sort_by: sort?.key,
          sort_dir: sort?.dir,
          page,
          per_page: 20,
        },
      });
      if (id === seq.current) setData(res);
    } catch (e) {
      if (id === seq.current)
        setError(
          e instanceof ApiError ? e.message : "Не удалось загрузить данные.",
        );
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [config.endpoint, query, filters, sort, page]);

  useEffect(() => {
    load();
  }, [load, reload]);
  const refresh = () => setReload((n) => n + 1);

  const remove = async () => {
    if (!target) return;
    setBusy(true);
    try {
      await api(`${config.endpoint}/${target.id}`, { method: "DELETE" });
      toast({ type: "success", title: config.deletedToast });
      if (page > 1 && (data?.data.length ?? 0) === 1) setPage(page - 1);
      refresh();
    } catch (e) {
      // 409 — есть связанные записи: показываем сообщение сервера
      toast({
        type: "error",
        title: "Не удалось удалить",
        text: e instanceof ApiError ? e.message : undefined,
      });
    } finally {
      setBusy(false);
      setTarget(null);
    }
  };

  const rows = data?.data ?? [];
  const meta = data?.meta;
  const Icon = config.icon;
  const iconBtn =
    "grid h-9 w-9 place-items-center rounded-lg text-ink-soft transition-colors";

  const columns: Column<T>[] = [
    ...config.columns,
    {
      key: "actions",
      header: "Действия",
      align: "right",
      render: (r) => (
        <div className="flex justify-end gap-1">
          {!config.noEdit && (
            <Tooltip text="Редактировать">
              <button
                aria-label="Редактировать"
                onClick={() => {
                  setEditing(r);
                  setFormOpen(true);
                }}
                className={`${iconBtn} hover:bg-primary-soft hover:text-primary`}
              >
                <Pencil className="h-4 w-4" />
              </button>
            </Tooltip>
          )}
          <Tooltip text="Удалить">
            <button
              aria-label="Удалить"
              onClick={() => setTarget(r)}
              className={`${iconBtn} hover:bg-danger-bg hover:text-danger`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </Tooltip>
        </div>
      ),
    },
  ];

  return (
    <>
      <Toolbar
        left={
          <>
            {config.searchPlaceholder && (
              <div className="w-full sm:w-80">
                <Input
                  icon={Search}
                  placeholder={config.searchPlaceholder}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Поиск"
                />
              </div>
            )}
            {config.filters?.map((f) => (
              <FilterSelect
                key={f.key}
                def={f}
                value={filters[f.key] ?? ""}
                onChange={(v) => {
                  setFilters((s) => ({ ...s, [f.key]: v }));
                  setPage(1);
                }}
              />
            ))}
          </>
        }
        right={
          <Button
            icon={Plus}
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            {config.createLabel}
          </Button>
        }
      />

      <DataTable<T>
        rows={rows}
        rowKey={(r) => r.id}
        columns={columns}
        loading={loading && !data}
        sort={sort}
        onSort={(s) => {
          setSort(s);
          setPage(1);
        }}
        empty={
          <Card className="border-0 shadow-none">
            {error ? (
              <EmptyState
                icon={Icon}
                title="Не удалось загрузить данные"
                text={error}
                action={
                  <Button variant="outline" onClick={refresh}>
                    Повторить
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={Icon}
                title={config.emptyTitle}
                text="Измените условия поиска или добавьте новую запись."
              />
            )}
          </Card>
        }
        footer={
          meta && {
            page: meta.current_page,
            lastPage: meta.last_page,
            total: meta.total,
            shown: rows.length,
            onPage: setPage,
          }
        }
      />

      <EntityForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        config={config}
        editing={editing}
        onSaved={(created) => {
          setFormOpen(false);
          toast({
            type: "success",
            title: created ? config.createdToast : config.updatedToast,
          });
          refresh();
        }}
      />
      <ConfirmDialog
        open={!!target}
        onClose={() => setTarget(null)}
        onConfirm={remove}
        loading={busy}
        danger
        title={config.deleteTitle}
        confirmLabel="Удалить"
        text={target ? config.deleteText(target) : null}
      />
    </>
  );
}
