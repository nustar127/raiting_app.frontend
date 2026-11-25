"use client";
import { Download, FileUp, Pencil, Plus, Search, ShieldBan, KeyRound, Inbox } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, StatCard } from "@/components/ui/Card";
import { DataTable, Toolbar, type SortState } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Checkbox, FormField, Input, Select, Switch, Textarea } from "@/components/ui/Field";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { ConfirmDialog, Drawer, Modal } from "@/components/ui/Overlay";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton, ProgressBar } from "@/components/ui/Skeleton";
import { Tabs } from "@/components/ui/Tabs";
import { useToast } from "@/components/ui/Toast";
import { Tooltip } from "@/components/ui/Tooltip";

interface Row { id: number; name: string; sub: string; login: string; role: string; blocked: boolean }
const ROWS: Row[] = [
  { id: 1, name: "Иванов Иван Иванович", sub: "Кафедра ПИКС", login: "ivanov_ii", role: "Преподаватель", blocked: false },
  { id: 2, name: "Сидорова Ксения Павловна", sub: "Группа 514371", login: "100001", role: "Студент", blocked: false },
  { id: 3, name: "Петров Алексей Сергеевич", sub: "Группа 514371", login: "100002", role: "Студент", blocked: true },
  { id: 4, name: "Косарева Елена Михайловна", sub: "Кафедра ПИКС", login: "kosareva_em", role: "Преподаватель", blocked: false },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="mb-10"><h2 className="mb-4 text-lg font-bold text-ink">{title}</h2>{children}</section>;
}

export default function UiKit() {
  const toast = useToast();
  const [tab, setTab] = useState("a");
  const [modal, setModal] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [sw, setSw] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [sel, setSel] = useState<Set<string | number>>(new Set());
  const [sort, setSort] = useState<SortState | null>({ key: "name", dir: "asc" });
  const [page, setPage] = useState(1);

  return (
    <div className="mx-auto max-w-[1100px] px-6 py-10">
      <PageHeader title="Библиотека компонентов" description="Все элементы интерфейса МРС БГУИР в одном месте" />

      <Section title="Кнопки">
        <div className="flex flex-wrap gap-3">
          <Button icon={Plus}>Создать</Button>
          <Button variant="outline" icon={FileUp}>Импортировать</Button>
          <Button variant="ghost">Отмена</Button>
          <Button variant="danger">Удалить</Button>
          <Button loading>Сохранение</Button>
          <Button disabled>Недоступно</Button>
          <Button size="sm" variant="outline" icon={Download}>Экспорт</Button>
        </div>
      </Section>

      <Section title="Поля ввода">
        <Card className="grid gap-5 p-6 md:grid-cols-2">
          <FormField label="Поиск"><Input icon={Search} placeholder="Поиск по ФИО или логину..." /></FormField>
          <FormField label="Логин" hint="Латиница, цифры и подчёркивание"><Input mono placeholder="ivanov_ii" /></FormField>
          <FormField label="Поле с ошибкой" error="Это поле обязательно для заполнения."><Input invalid defaultValue="" placeholder="Введите значение" /></FormField>
          <FormField label="Роль"><Select defaultValue=""><option value="" disabled>Выберите роль...</option><option>Администратор</option><option>Сотрудник деканата</option><option>Преподаватель</option><option>Студент</option></Select></FormField>
          <FormField label="Комментарий"><Textarea placeholder="Введите комментарий к оценке" /></FormField>
          <div className="space-y-4">
            <Checkbox checked={sw} onChange={setSw} label="Флажок" />
            <Switch checked={sw} onChange={setSw} label="Статус блокировки" />
          </div>
          <div className="md:col-span-2"><FileDropzone file={file} onFile={setFile} /></div>
        </Card>
      </Section>

      <Section title="Бейджи и аватары">
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone="success" dot>Активен</Badge><Badge tone="success" dot>Открыт</Badge><Badge tone="success" dot>Допущен</Badge>
          <Badge tone="danger" dot>Заблокирован</Badge><Badge tone="danger" dot>Не допущен</Badge>
          <Badge tone="neutral" dot>Закрыт</Badge><Badge tone="warning">Пересчёт…</Badge>
          <Badge tone="role">Преподаватель</Badge><Badge tone="role">Студент</Badge>
          <span className="mx-2 h-6 w-px bg-line" />
          <Avatar name="Иванов Иван" /><Avatar name="Сидорова Ксения" /><Avatar name="Петров Алексей" /><Avatar name="Коростелёва Юлия" solid />
        </div>
      </Section>

      <Section title="Карточки">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard label="Совокупный рейтинг" value={<>81.9<span className="ml-1 text-base font-medium text-ink-soft">/ 90</span></>} hint="за текущий период" badge={<Badge tone="success">Допущен</Badge>} />
          <StatCard label="Место в группе" value={<>3<span className="ml-1 text-base font-medium text-ink-soft">из 25</span></>} hint="группа 514371" />
          <Card className="p-5"><p className="text-sm text-ink-soft">Прогресс</p><p className="mt-3 text-[32px] font-bold leading-none">77.4</p><ProgressBar value={86} className="mt-4" /></Card>
        </div>
      </Section>

      <Section title="Таблица">
        <Toolbar
          left={<><div className="w-72"><Input icon={Search} placeholder="Поиск по ФИО или логину..." /></div><div className="w-52"><Select defaultValue="all"><option value="all">Фильтр по роли: Все</option><option>Преподаватель</option><option>Студент</option></Select></div></>}
          right={<><Button variant="outline" icon={FileUp}>Импортировать</Button><Button icon={Plus}>Создать</Button></>} />
        <DataTable<Row>
          rows={ROWS} rowKey={(r) => r.id} selectable selected={sel} onSelectedChange={setSel} sort={sort} onSort={setSort}
          rowClassName={(r) => (r.blocked ? "bg-[#FFFAFA]" : undefined)}
          footer={{ page, lastPage: 125, total: 1248, shown: ROWS.length, onPage: setPage }}
          columns={[
            { key: "name", header: "ФИО", sortable: true, render: (r) => (
              <div className="flex items-center gap-3"><Avatar name={r.name} size={40} /><div><div className="font-semibold">{r.name}</div><div className="text-[13px] text-ink-soft">{r.sub}</div></div></div>) },
            { key: "login", header: "Логин", sortable: true, render: (r) => <span className="font-mono text-[13px]">{r.login}</span> },
            { key: "role", header: "Роль", render: (r) => <Badge tone="role">{r.role}</Badge> },
            { key: "st", header: "Статус блокировки", render: (r) => r.blocked ? <Badge tone="danger" dot>Заблокирован</Badge> : <Badge tone="success" dot>Активен</Badge> },
            { key: "act", header: "Действия", align: "right", render: () => (
              <div className="flex justify-end gap-1">
                <Tooltip text="Редактировать"><button aria-label="Редактировать" className="grid h-9 w-9 place-items-center rounded-lg text-ink-soft hover:bg-primary-soft hover:text-primary"><Pencil className="h-4 w-4" /></button></Tooltip>
                <Tooltip text="Заблокировать"><button aria-label="Заблокировать" className="grid h-9 w-9 place-items-center rounded-lg text-ink-soft hover:bg-danger-bg hover:text-danger"><ShieldBan className="h-4 w-4" /></button></Tooltip>
                <Tooltip text="Сбросить пароль"><button aria-label="Сбросить пароль" className="grid h-9 w-9 place-items-center rounded-lg text-ink-soft hover:bg-primary-soft hover:text-primary"><KeyRound className="h-4 w-4" /></button></Tooltip>
              </div>) },
          ]} />
      </Section>

      <Section title="Окна, вкладки и уведомления">
        <div className="mb-5"><Tabs tabs={[{ id: "a", label: "Факультеты" }, { id: "b", label: "Кафедры" }, { id: "c", label: "Группы" }]} value={tab} onChange={setTab} /></div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => setModal(true)}>Модальное окно</Button>
          <Button variant="outline" onClick={() => setConfirm(true)}>Диалог подтверждения</Button>
          <Button variant="outline" onClick={() => setDrawer(true)}>Боковая панель</Button>
          <Button variant="outline" onClick={() => toast({ type: "success", title: "Пользователь создан", text: "Логин и временный пароль показаны один раз." })}>Успех</Button>
          <Button variant="outline" onClick={() => toast({ type: "error", title: "Не удалось сохранить", text: "Проверьте правильность заполнения полей." })}>Ошибка</Button>
        </div>
      </Section>

      <Section title="Пустое состояние и загрузка">
        <div className="grid gap-4 md:grid-cols-2">
          <Card><EmptyState icon={Inbox} title="Данные отсутствуют" text="По выбранным фильтрам ничего не найдено." action={<Button variant="outline">Сбросить фильтры</Button>} /></Card>
          <Card className="space-y-3 p-6"><Skeleton className="h-6 w-1/2" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-4/5" /><Skeleton className="h-10 w-full" /></Card>
        </div>
      </Section>

      <Modal open={modal} onClose={() => setModal(false)} title="Создание пользователя"
        footer={<><Button variant="outline" onClick={() => setModal(false)}>Отмена</Button><Button onClick={() => setModal(false)}>Сохранить</Button></>}>
        <div className="space-y-4">
          <FormField label="Фамилия"><Input placeholder="Введите фамилию" /></FormField>
          <FormField label="Логин"><Input mono placeholder="Придумайте логин" /></FormField>
          <Switch checked={sw} onChange={setSw} label="Статус блокировки" />
        </div>
      </Modal>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={() => setConfirm(false)} danger title="Заблокировать пользователя?" confirmLabel="Заблокировать"
        text="Пользователь не сможет войти в систему, пока вы не разблокируете учётную запись." />
      <Drawer open={drawer} onClose={() => setDrawer(false)} title="Комментарий к оценке">
        <div className="space-y-4 p-6"><FormField label="Текст комментария"><Textarea placeholder="Введите комментарий" /></FormField><Button>Сохранить</Button></div>
      </Drawer>
    </div>
  );
}
