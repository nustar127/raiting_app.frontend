"use client";
import { ChevronDown, LogOut, Menu, UserRound } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { resolveNav } from "@/lib/nav";
import type { User } from "@/lib/types";
import { Avatar } from "../ui/Avatar";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Overlay";
import { cn } from "../ui/cn";

export function Header({ user, onMenu }: { user: User; onMenu: () => void }) {
  const { logout } = useAuth();
  const pathname = usePathname();
  const { crumbs } = resolveNav(user.role.code, pathname);
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between gap-4 border-b border-line bg-white px-4 sm:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button onClick={onMenu} aria-label="Открыть меню" className="grid h-10 w-10 place-items-center rounded-ctl text-ink-soft hover:bg-app lg:hidden"><Menu className="h-5 w-5" /></button>
        <nav aria-label="Хлебные крошки" className="flex min-w-0 items-center gap-2 text-[15px]">
          {crumbs.map((c, i) => (
            <Fragment key={i}>
              {i > 0 && <span className="text-ink-faint">/</span>}
              <span className={cn("truncate", i === crumbs.length - 1 ? "font-semibold text-ink" : "hidden text-ink-soft sm:inline")}>{c}</span>
            </Fragment>
          ))}
        </nav>
      </div>

      <div className="relative" ref={box}>
        <button onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open}
          className="flex items-center gap-3 rounded-xl py-1.5 pl-1.5 pr-2.5 hover:bg-app">
          <Avatar name={user.full_name} size={44} solid />
          <span className="hidden text-left leading-tight sm:block">
            <span className="block text-[15px] font-bold text-ink">{user.full_name}</span>
            <span className="block text-[13px] text-ink-soft">{user.role.name}</span>
          </span>
          <ChevronDown className={cn("h-4 w-4 text-ink-soft transition-transform", open && "rotate-180")} />
        </button>
        {open && (
          <div role="menu" className="absolute right-0 top-[calc(100%+8px)] w-56 rounded-card border border-line bg-white p-1.5 shadow-pop [animation:pop-in_.15s]">
            <button role="menuitem" onClick={() => { setOpen(false); setProfile(true); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-ink hover:bg-app">
              <UserRound className="h-4 w-4 text-ink-soft" />Профиль
            </button>
            <button role="menuitem" onClick={logout} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-danger hover:bg-danger-bg">
              <LogOut className="h-4 w-4" />Выйти
            </button>
          </div>
        )}
      </div>

      <Modal open={profile} onClose={() => setProfile(false)} title="Профиль" width={460}
        footer={<Button variant="outline" onClick={() => setProfile(false)}>Закрыть</Button>}>
        <div className="mb-5 flex items-center gap-4">
          <Avatar name={user.full_name} size={56} solid />
          <div><p className="text-lg font-bold text-ink">{user.full_name}</p><p className="text-sm text-ink-soft">{user.role.name}</p></div>
        </div>
        <dl className="divide-y divide-line rounded-card border border-line text-sm">
          <div className="flex justify-between px-4 py-3"><dt className="text-ink-soft">Логин</dt><dd className="font-mono text-ink">{user.login}</dd></div>
          <div className="flex justify-between px-4 py-3"><dt className="text-ink-soft">Роль</dt><dd className="text-ink">{user.role.name}</dd></div>
          <div className="flex justify-between px-4 py-3"><dt className="text-ink-soft">Учётная запись создана</dt><dd className="font-mono text-ink">{formatDate(user.created_at)}</dd></div>
        </dl>
      </Modal>
    </header>
  );
}
