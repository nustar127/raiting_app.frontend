import type { ReactNode } from "react";

export function PageHeader({ title, description, aside }: { title: string; description?: string; aside?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-3xl">
        <h1 className="text-[32px] font-bold leading-tight tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-1.5 text-base text-ink-soft">{description}</p>}
      </div>
      {aside && <div className="flex items-center gap-3">{aside}</div>}
    </div>
  );
}
