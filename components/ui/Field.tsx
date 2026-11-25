"use client";

import { Check, ChevronDown } from "lucide-react";
import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "./cn";

const base =
  "w-full rounded-ctl border bg-white text-sm text-ink transition-colors placeholder:text-ink-faint " +
  "focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:bg-app disabled:text-ink-faint";

export function FormField({ label, error, hint, htmlFor, children }: {
  label: string; error?: string; hint?: string; htmlFor?: string; children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[13px] font-semibold text-ink">{label}</label>
      {children}
      {error ? <p role="alert" className="text-[13px] text-danger">{error}</p>
        : hint ? <p className="text-[13px] text-ink-soft">{hint}</p> : null}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: LucideIcon; invalid?: boolean; right?: ReactNode; mono?: boolean;
}
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { icon: Icon, invalid, right, mono, className, ...rest }, ref,
) {
  return (
    <div className="relative">
      {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />}
      <input
        ref={ref}
        {...rest}
        aria-invalid={invalid || undefined}
        className={cn(base, "h-10", Icon ? "pl-10" : "pl-3.5", right ? "pr-11" : "pr-3.5",
          invalid ? "border-danger focus:border-danger focus:ring-danger/15" : "border-line",
          mono && "font-mono", className)}
      />
      {right && <div className="absolute right-1.5 top-1/2 -translate-y-1/2">{right}</div>}
    </div>
  );
});

export function Textarea({ invalid, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return <textarea {...rest} className={cn(base, "min-h-24 px-3.5 py-2.5", invalid ? "border-danger" : "border-line", className)} />;
}

export function Select({ invalid, className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <div className="relative">
      <select {...rest} className={cn(base, "h-10 appearance-none pl-3.5 pr-10", invalid ? "border-danger" : "border-line", className)}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
    </div>
  );
}

export function Checkbox({ checked, onChange, label, ...rest }: {
  checked: boolean; onChange: (v: boolean) => void; label?: string; "aria-label"?: string;
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" {...rest} />
      <span className="grid h-[18px] w-[18px] place-items-center rounded-[5px] border border-[#C5CAE0] bg-white text-white transition-colors peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-primary">
        {checked && <Check className="h-3 w-3" strokeWidth={3} />}
      </span>
      {label && <span className="text-sm text-ink">{label}</span>}
    </label>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-3">
      <button
        type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={cn("relative h-6 w-11 rounded-full transition-colors", checked ? "bg-primary" : "bg-[#CBD0E4]")}
      >
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
      </button>
      {label && <span className="text-sm text-ink">{label}</span>}
    </label>
  );
}
