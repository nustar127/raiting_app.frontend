"use client";
import {
  KeyRound,
  FileUp,
  Pencil,
  Plus,
  Search,
  ShieldBan,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { CredentialsModal } from "@/components/users/CredentialsModal";
import { ImportUsersModal } from "@/components/users/ImportUsersModal";
import { UserFormModal } from "@/components/users/UserFormModal";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable, Toolbar, type SortState } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/ui/Overlay";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/Toast";
import { Tooltip } from "@/components/ui/Tooltip";
import { ApiError, api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatNumber, ROLE_NAMES } from "@/lib/format";
import type { Paginated, RoleCode } from "@/lib/types";
import { ROLE_OPTIONS, type Credentials, type UserRow } from "@/lib/users";

interface CredsView {
  title: string;
  fullName: string;
  roleName: string;
  credentials: Credentials;
}

export default function UsersPage() {
  const toast = useToast();
  const { user: me } = useAuth();

  const [data, setData] = useState<Paginated<UserRow> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [sort, setSort] = useState<SortState>({ key: "full_name", dir: "asc" });
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [creds, setCreds] = useState<CredsView | null>(null);
  const [blockTarget, setBlockTarget] = useState<UserRow | null>(null);
  const [resetTarget, setResetTarget] = useState<UserRow | null>(null);
  const [busy, setBusy] = useState(false);

  // Дебаунс поиска
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  // Загрузка списка (защита от гонки запросов)
  const seq = useRef(0);
  const load = useCallback(async () => {
    const id = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const res = await api<Paginated<UserRow>>("/users", {
        query: {
          search: query,
          role,
          sort_by: sort.key,
          sort_dir: sort.dir,
          page,
          per_page: 20,
        },
      });
      if (id === seq.current) setData(res);
    } catch (e) {
      if (id === seq.current)
        setError(
          e instanceof ApiError ? e.message : "Не удалось загрузить список.",
        );
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [query, role, sort, page]);

  useEffect(() => {
    load();
  }, [load, reload]);
  const refresh = () => setReload((n) => n + 1);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (u: UserRow) => {
    setEditing(u);
    setFormOpen(true);
  };

  const onSaved = (r: {
    credentials?: Credentials;
    fullName: string;
    roleCode: RoleCode;
    created: boolean;
  }) => {
    setFormOpen(false);
    refresh();
    if (r.created && r.credentials) {
      setCreds({
        title: "Пользователь создан",
        fullName: r.fullName,
        roleName: ROLE_NAMES[r.roleCode],
        credentials: r.credentials,
      });
    } else {
      toast({
        type: "success",
        title: r.created ? "Пользователь создан" : "Изменения сохранены",
      });
    }
  };

  const block = async () => {
    if (!blockTarget) return;
    setBusy(true);
    try {
      await api(`/users/${blockTarget.id}/block`, { method: "POST" });
      toast({
        type: "success",
        title: "Пользователь заблокирован",
        text: blockTarget.full_name,
      });
      setBlockTarget(null);
      refresh();
    } catch (e) {
      toast({
        type: "error",
        title: "Не удалось заблокировать",
        text: e instanceof ApiError ? e.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  const unblock = async (u: UserRow) => {
    try {
      await api(`/users/${u.id}/unblock`, { method: "POST" });
      toast({
        type: "success",
        title: "Пользователь разблокирован",
        text: u.full_name,
      });
      refresh();
    } catch (e) {
      toast({
        type: "error",
        title: "Не удалось разблокировать",
        text: e instanceof ApiError ? e.message : undefined,
      });
    }
  };

  const resetPassword = async () => {
    if (!resetTarget) return;
    setBusy(true);
    try {
      const res = await api<{ credentials: Credentials }>(
        `/users/${resetTarget.id}/reset-password`,
        { method: "POST" },
      );
      setCreds({
        title: "Пароль сброшен",
        fullName: resetTarget.full_name,
        roleName: resetTarget.role.name,
        credentials: res.credentials,
      });
      setResetTarget(null);
    } catch (e) {
      toast({
        type: "error",
        title: "Не удалось сбросить пароль",
        text: e instanceof ApiError ? e.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  const iconBtn =
    "grid h-9 w-9 place-items-center rounded-lg text-ink-soft transition-colors";
  const rows = data?.data ?? [];
  const meta = data?.meta;

  return (
    <>
      <PageHeader
        title="Управление пользователями"
        description="Создание учётных записей, распределение ролей и контроль доступа к системе"
        aside={
          meta && (
            <div className="rounded-card border border-line bg-white px-4 py-2.5 text-sm text-ink-soft shadow-card">
              Всего пользователей:{" "}
              <b className="ml-1 text-base text-primary">
                {formatNumber(meta.total)}
              </b>
            </div>
          )
        }
      />

      <Toolbar
        left={
          <>
            <div className="w-full sm:w-80">
              <Input
                icon={Search}
                placeholder="Поиск по ФИО или логину..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Поиск"
              />
            </div>
            <div className="w-full sm:w-60">
              <Select
                value={role}
                onChange={(e) => {
                  setRole(e.target.value);
                  setPage(1);
                }}
                aria-label="Фильтр по роли"
              >
                <option value="">Фильтр по роли: Все</option>
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </Select>
            </div>
          </>
        }
        right={
          <>
            <Button
              variant="outline"
              icon={FileUp}
              onClick={() => setImportOpen(true)}
            >
              Импортировать
            </Button>
            <Button icon={Plus} onClick={openCreate}>
              Создать
            </Button>
          </>
        }
      />

      <DataTable<UserRow>
        rows={rows}
        rowKey={(r) => r.id}
        loading={loading && !data}
        sort={sort}
        onSort={(s) => {
          setSort(s);
          setPage(1);
        }}
        rowClassName={(r) => (r.is_blocked ? "bg-[#FFFAFA]" : undefined)}
        empty={
          <Card className="border-0 shadow-none">
            {error ? (
              <EmptyState
                icon={Users}
                title="Не удалось загрузить список"
                text={error}
                action={
                  <Button variant="outline" onClick={refresh}>
                    Повторить
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={Users}
                title="Пользователи не найдены"
                text="Измените условия поиска или создайте нового пользователя."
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
        columns={[
          {
            key: "full_name",
            header: "ФИО",
            sortable: true,
            render: (r) => (
              <div className="flex items-center gap-3">
                <Avatar name={r.full_name} size={40} />
                <div className="min-w-0">
                  <div className="font-semibold text-ink">{r.full_name}</div>
                  {r.subtitle && (
                    <div
                      className={`text-[13px] ${r.is_blocked ? "text-danger" : "text-ink-soft"}`}
                    >
                      {r.subtitle}
                    </div>
                  )}
                </div>
              </div>
            ),
          },
          {
            key: "login",
            header: "Логин",
            sortable: true,
            render: (r) => (
              <span className="font-mono text-[13px]">{r.login}</span>
            ),
          },
          {
            key: "role",
            header: "Роль",
            sortable: true,
            render: (r) => <Badge tone="role">{r.role.name}</Badge>,
          },
          {
            key: "is_blocked",
            header: "Статус блокировки",
            sortable: true,
            render: (r) =>
              r.is_blocked ? (
                <Badge tone="danger" dot>
                  Заблокирован
                </Badge>
              ) : (
                <Badge tone="success" dot>
                  Активен
                </Badge>
              ),
          },
          {
            key: "actions",
            header: "Действия",
            align: "right",
            render: (r) => {
              const self = r.id === me?.id;
              return (
                <div className="flex justify-end gap-1">
                  <Tooltip text="Редактировать">
                    <button
                      aria-label="Редактировать"
                      onClick={() => openEdit(r)}
                      className={`${iconBtn} hover:bg-primary-soft hover:text-primary`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </Tooltip>
                  {!self &&
                    (r.is_blocked ? (
                      <Tooltip text="Разблокировать">
                        <button
                          aria-label="Разблокировать"
                          onClick={() => unblock(r)}
                          className={`${iconBtn} text-success-fg hover:bg-success-bg`}
                        >
                          <ShieldCheck className="h-4 w-4" />
                        </button>
                      </Tooltip>
                    ) : (
                      <Tooltip text="Заблокировать">
                        <button
                          aria-label="Заблокировать"
                          onClick={() => setBlockTarget(r)}
                          className={`${iconBtn} hover:bg-danger-bg hover:text-danger`}
                        >
                          <ShieldBan className="h-4 w-4" />
                        </button>
                      </Tooltip>
                    ))}
                  {!self && (
                    <Tooltip text="Сбросить пароль">
                      <button
                        aria-label="Сбросить пароль"
                        onClick={() => setResetTarget(r)}
                        className={`${iconBtn} hover:bg-primary-soft hover:text-primary`}
                      >
                        <KeyRound className="h-4 w-4" />
                      </button>
                    </Tooltip>
                  )}
                </div>
              );
            },
          },
        ]}
      />

      <UserFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        editing={editing}
        onSaved={onSaved}
      />
      <ImportUsersModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={refresh}
      />
      <CredentialsModal
        open={!!creds}
        onClose={() => setCreds(null)}
        title={creds?.title ?? ""}
        fullName={creds?.fullName ?? ""}
        roleName={creds?.roleName ?? ""}
        credentials={creds?.credentials ?? null}
      />
      <ConfirmDialog
        open={!!blockTarget}
        onClose={() => setBlockTarget(null)}
        onConfirm={block}
        loading={busy}
        danger
        title="Заблокировать пользователя?"
        confirmLabel="Заблокировать"
        text={
          <>
            Пользователь <b className="text-ink">{blockTarget?.full_name}</b>{" "}
            сразу потеряет доступ к системе и не сможет войти, пока вы его не
            разблокируете.
          </>
        }
      />
      <ConfirmDialog
        open={!!resetTarget}
        onClose={() => setResetTarget(null)}
        onConfirm={resetPassword}
        loading={busy}
        title="Сбросить пароль?"
        confirmLabel="Сбросить пароль"
        text={
          <>
            Для <b className="text-ink">{resetTarget?.full_name}</b> будет
            создан новый временный пароль. Текущие сессии пользователя
            завершатся.
          </>
        }
      />
    </>
  );
}
