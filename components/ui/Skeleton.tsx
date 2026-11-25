import { cn } from "./cn";
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-ctl bg-[#E9ECF5]", className)} />;
}
export function ProgressBar({ value, tone = "primary", className }: { value: number; tone?: "primary" | "danger" | "success"; className?: string }) {
  const color = tone === "danger" ? "bg-danger" : tone === "success" ? "bg-success-fg" : "bg-primary";
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-[#E9ECF5]", className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("h-full rounded-full transition-all", color)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}
