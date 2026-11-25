"use client";
import { cn } from "./cn";

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="flex gap-1 border-b border-line">
      {tabs.map((t) => (
        <button
          key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}
          className={cn("-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors",
            value === t.id ? "border-primary text-primary" : "border-transparent text-ink-soft hover:text-ink")}
        >{t.label}</button>
      ))}
    </div>
  );
}
