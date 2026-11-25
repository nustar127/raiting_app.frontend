"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "./cn";

function pages(current: number, last: number): (number | "…")[] {
  if (last <= 6) return Array.from({ length: last }, (_, i) => i + 1);
  const set = new Set([1, 2, 3, last, current - 1, current, current + 1].filter((p) => p >= 1 && p <= last));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  sorted.forEach((p, i) => { if (i && p - sorted[i - 1] > 1) out.push("…"); out.push(p); });
  return out;
}

export function Pagination({ page, lastPage, onChange }: { page: number; lastPage: number; onChange: (p: number) => void }) {
  const arrow = "grid h-9 w-9 place-items-center rounded-ctl border border-line bg-white text-ink-soft hover:bg-app disabled:opacity-40 disabled:hover:bg-white";
  return (
    <nav aria-label="Страницы" className="flex items-center gap-1">
      <button className={arrow} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Предыдущая страница"><ChevronLeft className="h-4 w-4" /></button>
      {pages(page, lastPage).map((p, i) => p === "…" ? (
        <span key={`e${i}`} className="w-8 text-center text-ink-faint">…</span>
      ) : (
        <button key={p} onClick={() => onChange(p)} aria-current={p === page ? "page" : undefined}
          className={cn("h-9 min-w-9 rounded-ctl px-2 text-sm font-semibold transition-colors",
            p === page ? "bg-primary text-white" : "text-ink-soft hover:bg-primary-soft hover:text-primary")}>{p}</button>
      ))}
      <button className={arrow} disabled={page >= lastPage} onClick={() => onChange(page + 1)} aria-label="Следующая страница"><ChevronRight className="h-4 w-4" /></button>
    </nav>
  );
}
