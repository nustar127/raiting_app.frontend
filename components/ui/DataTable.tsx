"use client";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import type { ReactNode } from "react";
import { formatNumber } from "@/lib/format";
import { Checkbox } from "./Field";
import { Pagination } from "./Pagination";
import { Skeleton } from "./Skeleton";
import { cn } from "./cn";

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  sortable?: boolean;
  align?: "left" | "right";
  className?: string;
}
export interface SortState { key: string; dir: "asc" | "desc" }

interface Props<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  empty?: ReactNode;
  selectable?: boolean;
  selected?: Set<string | number>;
  onSelectedChange?: (s: Set<string | number>) => void;
  sort?: SortState | null;
  onSort?: (s: SortState) => void;
  rowClassName?: (row: T) => string | undefined;
  footer?: { page: number; lastPage: number; total: number; shown: number; noun?: string; onPage: (p: number) => void };
}

export function DataTable<T>({ columns, rows, rowKey, loading, empty, selectable, selected, onSelectedChange, sort, onSort, rowClassName, footer }: Props<T>) {
  const allSelected = rows.length > 0 && rows.every((r) => selected?.has(rowKey(r)));
  const toggleAll = (v: boolean) => onSelectedChange?.(v ? new Set(rows.map(rowKey)) : new Set());
  const toggleOne = (id: string | number, v: boolean) => {
    const next = new Set(selected); v ? next.add(id) : next.delete(id); onSelectedChange?.(next);
  };
  const clickSort = (c: Column<T>) => {
    if (!c.sortable || !onSort) return;
    onSort({ key: c.key, dir: sort?.key === c.key && sort.dir === "asc" ? "desc" : "asc" });
  };

  return (
    <div className="overflow-hidden rounded-card border border-line bg-white shadow-card">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left">
          <thead>
            <tr className="bg-[#FAFBFD]">
              {selectable && (
                <th className="w-12 py-3.5 pl-5 pr-2"><Checkbox checked={allSelected} onChange={toggleAll} aria-label="Выбрать все строки" /></th>
              )}
              {columns.map((c) => (
                <th key={c.key} aria-sort={sort?.key === c.key ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}
                  className={cn("px-4 py-3.5 text-xs font-semibold uppercase tracking-wide text-ink-soft", c.align === "right" && "text-right", c.className)}>
                  {c.sortable ? (
                    <button onClick={() => clickSort(c)} className="inline-flex items-center gap-1.5 uppercase hover:text-ink">
                      {c.header}
                      {sort?.key === c.key ? (sort.dir === "asc" ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />)
                        : <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />}
                    </button>
                  ) : c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? Array.from({ length: 4 }).map((_, i) => (
              <tr key={i} className="border-t border-line">
                {selectable && <td className="py-4 pl-5"><Skeleton className="h-[18px] w-[18px]" /></td>}
                {columns.map((c) => <td key={c.key} className="px-4 py-4"><Skeleton className="h-5 w-full max-w-[160px]" /></td>)}
              </tr>
            )) : rows.map((row) => {
              const id = rowKey(row);
              return (
                <tr key={id} className={cn("border-t border-line transition-colors hover:bg-[#FAFBFE]", selected?.has(id) && "bg-primary-soft/40", rowClassName?.(row))}>
                  {selectable && (
                    <td className="py-4 pl-5 pr-2"><Checkbox checked={!!selected?.has(id)} onChange={(v) => toggleOne(id, v)} aria-label="Выбрать строку" /></td>
                  )}
                  {columns.map((c) => (
                    <td key={c.key} className={cn("px-4 py-4 align-middle text-sm text-ink", c.align === "right" && "text-right", c.className)}>{c.render(row)}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!loading && rows.length === 0 && empty}
      {footer && !loading && rows.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-[#FAFBFD] px-5 py-3.5">
          <p className="text-sm text-ink-soft">
            Показано <b className="text-ink">{formatNumber(footer.shown)}</b> из <b className="text-ink">{formatNumber(footer.total)}</b> {footer.noun ?? "записей"}
          </p>
          <Pagination page={footer.page} lastPage={footer.lastPage} onChange={footer.onPage} />
        </div>
      )}
    </div>
  );
}

export function Toolbar({ left, right }: { left?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-white p-4 shadow-card">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">{left}</div>
      <div className="flex flex-wrap items-center gap-3">{right}</div>
    </div>
  );
}
