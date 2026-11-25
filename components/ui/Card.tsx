import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={cn("rounded-card border border-line bg-white shadow-card", className)} />;
}

export function StatCard({ label, value, hint, badge }: { label: string; value: ReactNode; hint?: string; badge?: ReactNode }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm text-ink-soft">{label}</span>{badge}
      </div>
      <div className="mt-3 text-[32px] font-bold leading-none tracking-tight text-ink">{value}</div>
      {hint && <div className="mt-2 text-[13px] text-ink-soft">{hint}</div>}
    </Card>
  );
}
