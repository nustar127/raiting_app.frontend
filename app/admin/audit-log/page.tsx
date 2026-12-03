"use client";
import { History, RotateCcw, Search } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  DataTable,
  type Column,
  type SortState,
} from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField, Input, Select } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { ApiError, api } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { formatDateTime } from "@/lib/reports";
import type { Paginated } from "@/lib/types";

interface AuditEntry {
  id: number;
  created_at: string;
  user: {
    id: number;
    full_name: string;
    login: string;
    role: { code: string; name: string };
  } | null;
  action: string;
  action_label: string;
  entity_type: string | null;
  entity_id: number | null;
  description: string | null;
  ip_address: string | null;
}
interface ActionOption {
  code: string;
  label: string;
}

/** Цвет бейджа по коду действия */
function tone(code: string): BadgeTone {
  if (code === "auth.login_failed") return "warning";
  if (/(deleted|blocked)$/.test(code) && !code.endsWith("unblocked"))
    return "danger";
  if (/(created|unblocked|approved|opened)$/.test(code)) return "success";
  if (code.startsWith("auth.")) return "neutral";
  return "role";
}

export default function AuditLogPage() {
  const [data, setData] = useState<Paginated<AuditEntry> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [actions, setActions] = useState<ActionOption[]>([]);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [action, setAction] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sort, setSort] = useState<SortState>({
    key: "created_at",
    dir: "desc",
  });
  const [page, setPage] = useState(1);

  const rangeError =
    dateFrom && dateTo && dateFrom > dateTo
      ? "Дата «с» не может быть позже даты «по»."
      : null;

  useEffect(() => {
    api<{ data: ActionOption[] }>("/audit-logs/actions")
      .then((r) => setActions(r.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const seq = useRef(0);
  const load = useCallback(async () => {
    if (rangeError) return;
    const id = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const res = await api<Paginated<AuditEntry>>("/audit-logs", {
        query: {
          search: query,
          action,
          date_from: dateFrom,
          date_to: dateTo,
          sort_by: sort.key,
          sort_dir: sort.dir,
          page,
          per_page: 25,
        },
      });
      if (id === seq.current) setData(res);
    } catch (e) {
      if (id === seq.current)
        setError(
          e instanceof ApiError ? e.message : "Не удалось загрузить журнал.",
        );
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [query, action, dateFrom, dateTo, sort, page, rangeError]);
  useEffect(() => {
    load();
  }, [load]);

  const filtered = !!(search || action || dateFrom || dateTo);
  const reset = () => {
    setSearch("");
    setQuery("");
    setAction("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const rows = data?.data ?? [];
  const meta = data?.meta;

  const columns: Column<AuditEntry>[] = [
    {
      key: "created_at",
      header: "Дата и время",
      sortable: true,
      className: "whitespace-nowrap",
      render: (e) => (
        <span className="font-mono text-[13px]">
          {formatDateTime(e.created_at)}
        </span>
      ),
    },
    {
      key: "user",
      header: "Пользователь",
      sortable: true,
      render: (e) =>
        e.user ? (
          <div>
            <div className="font-semibold text-ink">{e.user.full_name}</div>
            <div className="mt-0.5 flex items-center gap-2 text-[13px] text-ink-soft">
              <span className="font-mono">{e.user.login}</span>
              <span>·</span>
              <span>{e.user.role.name}</span>
            </div>
          </div>
        ) : (
          <Badge tone="neutral">Система</Badge>
        ),
    },
    {
      key: "action",
      header: "Действие",
      sortable: true,
      render: (e) => <Badge tone={tone(e.action)}>{e.action_label}</Badge>,
    },
    {
      key: "description",
      header: "Описание",
      render: (e) => (
        <div className="max-w-md">
          <p className="text-sm text-ink">{e.description ?? "—"}</p>
          {e.entity_type && e.entity_id !== null && (
            <p className="mt-0.5 font-mono text-xs text-ink-faint">
              {e.entity_type} #{e.entity_id}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "ip",
      header: "IP-адрес",
      render: (e) => (
        <span className="font-mono text-[13px] text-ink-soft">
          {e.ip_address ?? "—"}
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Журнал действий"
        description="История действий пользователей в системе. Записи нельзя изменить или удалить"
        aside={
          meta && (
            <div className="rounded-card border border-line bg-white px-4 py-2.5 text-sm text-ink-soft shadow-card">
              Записей:{" "}
              <b className="ml-1 text-base text-primary">
                {formatNumber(meta.total)}
              </b>
            </div>
          )
        }
      />

      <Card className="mb-6 p-5">
        <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-[1.6fr_1.4fr_1fr_1fr_auto]">
          <FormField label="Пользователь" htmlFor="a-search">
            <Input
              id="a-search"
              icon={Search}
              placeholder="Поиск по ФИО или логину..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </FormField>
          <FormField label="Действие" htmlFor="a-action">
            <Select
              id="a-action"
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Все действия</option>
              {actions.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.label}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField
            label="Дата с"
            htmlFor="a-from"
            error={rangeError ?? undefined}
          >
            <Input
              id="a-from"
              type="date"
              mono
              value={dateFrom}
              invalid={!!rangeError}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
            />
          </FormField>
          <FormField label="Дата по" htmlFor="a-to">
            <Input
              id="a-to"
              type="date"
              mono
              value={dateTo}
              invalid={!!rangeError}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />
          </FormField>
          <div className="md:pt-[26px]">
            <Button
              variant="outline"
              icon={RotateCcw}
              disabled={!filtered}
              onClick={reset}
            >
              Сбросить
            </Button>
          </div>
        </div>
      </Card>

      <DataTable<AuditEntry>
        rows={rows}
        rowKey={(e) => e.id}
        columns={columns}
        loading={loading && !data}
        sort={sort}
        onSort={(s) => {
          setSort(s);
          setPage(1);
        }}
        rowClassName={(e) =>
          e.action === "auth.login_failed" ? "bg-[#FFFDF7]" : undefined
        }
        empty={
          error ? (
            <EmptyState
              icon={History}
              title="Не удалось загрузить журнал"
              text={error}
              action={
                <Button variant="outline" onClick={load}>
                  Повторить
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={History}
              title="Записи не найдены"
              text={
                filtered
                  ? "Измените условия поиска или фильтры."
                  : "Журнал пока пуст."
              }
              action={
                filtered ? (
                  <Button variant="outline" onClick={reset}>
                    Сбросить фильтры
                  </Button>
                ) : undefined
              }
            />
          )
        }
        footer={
          meta && {
            page: meta.current_page,
            lastPage: meta.last_page,
            total: meta.total,
            shown: rows.length,
            noun: "записей",
            onPage: setPage,
          }
        }
      />
    </>
  );
}
