"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV, resolveNav } from "@/lib/nav";
import type { RoleCode } from "@/lib/types";
import { cn } from "../ui/cn";
import { Logo } from "./Logo";

export function SidebarContent({ role, onNavigate }: { role: RoleCode; onNavigate?: () => void }) {
  const pathname = usePathname();
  const nav = NAV[role];
  const { activeHref } = resolveNav(role, pathname);
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-[72px] shrink-0 items-center border-b border-line px-6"><Logo caption={nav.caption} role={role} /></div>
      <nav aria-label="Основное меню" className="flex-1 space-y-1 overflow-y-auto p-4">
        {nav.items.map(({ href, label, icon: Icon }) => {
          const active = href === activeHref;
          return (
            <Link key={href} href={href} onClick={onNavigate} aria-current={active ? "page" : undefined}
              className={cn("flex items-center gap-3 rounded-ctl px-4 py-3 text-[15px] font-medium transition-colors",
                active ? "bg-primary text-white shadow-card" : "text-ink-soft hover:bg-primary-soft hover:text-primary")}>
              <Icon className="h-5 w-5 shrink-0" />
              <span className="leading-snug">{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function Sidebar({ role }: { role: RoleCode }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] border-r border-line lg:block">
      <SidebarContent role={role} />
    </aside>
  );
}
