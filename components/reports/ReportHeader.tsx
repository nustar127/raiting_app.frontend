import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { formatDateTime } from "@/lib/reports";

/** Шапка отчёта: название, период, дата формирования, справа кнопки экспорта */
export function ReportHeader({
  title,
  period,
  generatedAt,
  lines,
  actions,
}: {
  title: string;
  period: string;
  generatedAt: string;
  lines?: string[];
  actions: ReactNode;
}) {
  return (
    <Card className="mb-5 flex flex-wrap items-start justify-between gap-4 p-5">
      <div>
        <h2 className="text-xl font-bold text-ink">{title}</h2>
        <p className="mt-1 text-sm text-ink-soft">{period}</p>
        {lines?.map((l) => (
          <p key={l} className="text-sm text-ink-soft">
            {l}
          </p>
        ))}
        <p className="mt-2 text-[13px] text-ink-faint">
          Сформирован:{" "}
          <span className="font-mono">{formatDateTime(generatedAt)}</span>
        </p>
      </div>
      {actions}
    </Card>
  );
}

export function ErrorBanner({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="no-print mb-5 rounded-ctl border border-[#F7C6CE] bg-danger-bg px-4 py-3 text-sm text-danger-fg"
    >
      {children}
    </div>
  );
}
