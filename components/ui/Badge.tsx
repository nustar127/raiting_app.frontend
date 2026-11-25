import type { ReactNode } from "react";
import { cn } from "./cn";

export type BadgeTone = "success" | "danger" | "neutral" | "warning" | "role";
const tones: Record<BadgeTone, { box: string; dot: string }> = {
  success: { box: "bg-success-bg text-success-fg border-[#BFE8D1]", dot: "bg-success-fg" },
  danger: { box: "bg-danger-bg text-danger-fg border-[#F7C6CE]", dot: "bg-danger-fg" },
  neutral: { box: "bg-neutral-bg text-neutral-fg border-line", dot: "bg-neutral-fg" },
  warning: { box: "bg-warning-bg text-warning-fg border-[#F6DDB0]", dot: "bg-warning-fg" },
  role: { box: "bg-primary-soft text-primary border-[#D5DAF6]", dot: "bg-primary" },
};

export function Badge({ tone = "neutral", dot, children, className }: {
  tone?: BadgeTone; dot?: boolean; children: ReactNode; className?: string;
}) {
  const t = tones[tone];
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[13px] font-semibold", t.box, className)}>
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", t.dot)} />}
      {children}
    </span>
  );
}
