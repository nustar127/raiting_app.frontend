"use client";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { roleHome } from "@/lib/nav";
import type { RoleCode } from "@/lib/types";
import { AppShell } from "./AppShell";

export function FullScreenLoader() {
  return <div className="grid min-h-screen place-items-center bg-app"><Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Загрузка" /></div>;
}

/** Пускает только свою роль: чужую отправляет на её главную, без входа — на /login, с временным паролем — на /change-password */
export function RoleGuard({ role, children }: { role: RoleCode; children: ReactNode }) {
  const { user, status } = useAuth();
  const router = useRouter();

  const target =
    status === "anonymous" ? "/login"
    : user?.must_change_password ? "/change-password"
    : user && user.role.code !== role ? roleHome(user.role.code)
    : null;

  useEffect(() => { if (target) router.replace(target); }, [target, router]);

  if (status === "loading" || target || !user) return <FullScreenLoader />;
  return <AppShell user={user}>{children}</AppShell>;
}
