import { GraduationCap, Landmark } from "lucide-react";
import type { RoleCode } from "@/lib/types";

export function Logo({ caption, role }: { caption: string; role?: RoleCode }) {
  const Icon = role === "dean" ? Landmark : GraduationCap;
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary text-white shadow-card"><Icon className="h-6 w-6" /></span>
      <div className="leading-tight">
        <div className="text-xl font-extrabold tracking-tight text-primary">МРС БГУИР</div>
        <div className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-soft">{caption}</div>
      </div>
    </div>
  );
}
