"use client";
import { PieChart } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Donut, HBars } from "@/components/charts/Charts";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, StatCard } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField, Select } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { RatingBar } from "@/components/ui/RatingBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { ApiError, api } from "@/lib/api";
import { formatNumber, formatRating, RATING_MAX } from "@/lib/format";
import type { Paginated, Period } from "@/lib/types";

interface FacultyRow {
  faculty_id: number;
  name: string;
  short_name: string;
  period: { id: number; status: "open" | "closed" } | null;
  groups_count: number;
  students_count: number;
  avg_rating: number | null;
  admitted_count: number;
  not_admitted_count: number;
}
interface Overview {
  academic_year: number;
  semester: number;
  totals: {
    faculties_count: number; groups_count: number; students_count: number;
    avg_rating: number | null; admitted_count: number; not_admitted_count: number;
  };
  faculties: FacultyRow[];
}
interface Term { year: number; semester: number }

const termKey = (t: Term) => `${t.year}-${t.semester}`;
const termLabel = (t: Term) => `${t.semester} семестр ${t.year}/${t.year + 1}`;

export default function AdminDashboardsPage() {
  const [terms, setTerms] = useState<Term[] | null>(null);
  const [term, setTerm] = useState("");
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Семестры берём из существующих периодов (уникальные «год + семестр»), новые — первыми
  useEffect(() => {
    api<Paginated<Period>>("/periods", { query: { per_page: 100 } })
      .then((r) => {
        const map = new Map<string, Term & { open: boolean }>();
        r.data.forEach((p) => {
          const t = { year: p.academic_year, semester: p.semester, open: p.status === "open" };
          const k = termKey(t);
          map.set(k, { ...t, open: t.open || !!map.get(k)?.open });
        });
        const list = [...map.values()].sort((a, b) => b.year - a.year || b.semester - a.semester);
        setTerms(list);
        const first = list.find((t) => t.open) ?? list[0];
        if (first) setTerm(termKey(first));
      })
      .catch((e) => { setTerms([]); setError(e instanceof ApiError ? e.message : "Не удалось загрузить периоды."); });
  }, []);

  const seq = useRef(0);
  const load = useCallback(async () => {
    if (!term) return;
    const [year, semester] = term.split("-");
    const id = ++seq.current;
    setLoading(true); setError(null);
    try {
      const res = await api<{ data: Overview }>("/dashboard/overview", { query: { academic_year: year, semester } });
      if (id === seq.current) setData(res.data);
    } catch (e) {
      if (id === seq.current) { setData(null); setError(e instanceof ApiError ? e.message : "Не удалось загрузить дашборд."); }
    } finally { if (id === seq.current) setLoading(false); }
  }, [term]);
  useEffect(() => { load(); }, [load]);

  const withPeriod = useMemo(() => (data?.faculties ?? []).filter((f) => f.period), [data]);
  const t = data?.totals;
  const admittedPct = t && t.students_count > 0 ? Math.round((t.admitted_count / t.students_count) * 100) : null;
  const noTerms = terms !== null && terms.length === 0;

  return (
    <>
      <PageHeader title="Дашборды" description={`Сводные показатели рейтинга по всем факультетам · шкала до ${RATING_MAX} баллов`} />

      {noTerms ? (
        <Card>
          <EmptyState icon={PieChart} title={error ? "Не удалось загрузить периоды" : "Периодов пока нет"}
            text={error ?? "Деканаты создают периоды в разделе «Периоды рейтинга». После этого здесь появится сводка."} />
        </Card>
      ) : (
        <>
          <Card className="mb-6 p-5">
            <div className="grid items-end gap-4 md:grid-cols-[minmax(0,420px)_auto]">
              <FormField label="Семестр" htmlFor="o-term">
                <Select id="o-term" value={term} disabled={!terms} onChange={(e) => setTerm(e.target.value)}>
                  {!terms && <option>Загрузка...</option>}
                  {terms?.map((x) => <option key={termKey(x)} value={termKey(x)}>{termLabel(x)}</option>)}
                </Select>
              </FormField>
              {data && <p className="text-sm text-ink-soft md:pb-2.5">Факультетов: <b className="text-ink">{data.totals.faculties_count}</b></p>}
            </div>
          </Card>

          {error && !data && (
            <Card><EmptyState icon={PieChart} title="Не удалось загрузить дашборд" text={error} action={<Button variant="outline" onClick={load}>Повторить</Button>} /></Card>
          )}

          {!error && !data && (
            <div className="space-y-5">
              <div className="grid gap-5 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32 w-full rounded-card" />)}</div>
              <div className="grid gap-5 xl:grid-cols-2"><Skeleton className="h-72 w-full rounded-card" /><Skeleton className="h-72 w-full rounded-card" /></div>
            </div>
          )}

          {data && t && (
            <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"} aria-busy={loading}>
              <div className="mb-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Студентов" value={formatNumber(t.students_count)} hint={`групп: ${formatNumber(t.groups_count)}`} />
                <StatCard label="Средний рейтинг" value={<>{formatRating(t.avg_rating)}<span className="ml-1 text-base font-medium text-ink-soft">/ {RATING_MAX}</span></>} hint="по вузу" />
                <StatCard label="Допущены" value={formatNumber(t.admitted_count)} hint={admittedPct === null ? undefined : `${admittedPct}% студентов`} badge={<Badge tone="success" dot>Допуск</Badge>} />
                <StatCard label="Не допущены" value={formatNumber(t.not_admitted_count)} hint="есть модуль с рейтингом 0" badge={<Badge tone="danger" dot>Нет допуска</Badge>} />
              </div>

              {t.students_count === 0 ? (
                <Card><EmptyState icon={PieChart} title="Данные отсутствуют" text="За выбранный семестр нет студентов с рейтингом." /></Card>
              ) : (
                <div className="mb-6 grid gap-6 xl:grid-cols-2">
                  <Card className="p-6">
                    <h2 className="text-lg font-bold text-ink">Средний рейтинг по факультетам</h2>
                    <p className="mb-5 mt-0.5 text-sm text-ink-soft">Шкала от 0 до {RATING_MAX}</p>
                    {withPeriod.length
                      ? <HBars items={withPeriod.map((f) => ({ id: f.faculty_id, label: f.short_name, value: f.avg_rating, hint: `${formatNumber(f.students_count)} студ.` }))} />
                      : <p className="py-10 text-center text-sm text-ink-soft">Ни у одного факультета нет периода за этот семестр.</p>}
                  </Card>
                  <Card className="p-6">
                    <h2 className="text-lg font-bold text-ink">Допуск к аттестации</h2>
                    <p className="mb-6 mt-0.5 text-sm text-ink-soft">Все студенты вуза за выбранный семестр</p>
                    <Donut parts={[
                      { label: "Допущены", value: t.admitted_count, color: "#0F7A4A" },
                      { label: "Не допущены", value: t.not_admitted_count, color: "#C8102E" },
                    ]} />
                  </Card>
                </div>
              )}

              <h2 className="mb-3 text-lg font-bold text-ink">Факультеты</h2>
              <DataTable<FacultyRow>
                rows={data.faculties}
                rowKey={(f) => f.faculty_id}
                empty={<EmptyState icon={PieChart} title="Факультетов нет" text="Добавьте факультеты в разделе «Справочники»." />}
                columns={[
                  {
                    key: "faculty", header: "Факультет",
                    render: (f) => (
                      <div>
                        <div className="font-semibold text-ink">{f.short_name}</div>
                        <div className="text-[13px] text-ink-soft">{f.name}</div>
                      </div>
                    ),
                  },
                  {
                    key: "period", header: "Период",
                    render: (f) => !f.period ? <Badge tone="neutral">Период не создан</Badge>
                      : f.period.status === "open" ? <Badge tone="success" dot>Открыт</Badge> : <Badge tone="neutral" dot>Закрыт</Badge>,
                  },
                  { key: "groups", header: "Групп", render: (f) => <span className="font-mono text-[13px]">{formatNumber(f.groups_count)}</span> },
                  { key: "students", header: "Студентов", render: (f) => <span className="font-mono text-[13px]">{formatNumber(f.students_count)}</span> },
                  { key: "avg", header: "Средний рейтинг", render: (f) => <RatingBar value={f.avg_rating} width="w-36" /> },
                  { key: "admitted", header: "Допущены", render: (f) => <span className="font-mono text-[13px] text-success-fg">{formatNumber(f.admitted_count)}</span> },
                  { key: "not", header: "Не допущены", render: (f) => <span className={`font-mono text-[13px] ${f.not_admitted_count ? "text-danger" : "text-ink-soft"}`}>{formatNumber(f.not_admitted_count)}</span> },
                ]}
              />
            </div>
          )}
        </>
      )}
    </>
  );
}