"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { api, registerApiHandlers, tokenStore } from "./api";
import type { LoginResponse, User } from "./types";

type Status = "loading" | "authenticated" | "anonymous";

interface AuthValue {
  user: User | null;
  status: Status;
  login: (login: string, password: string) => Promise<LoginResponse>;
  logout: () => Promise<void>;
  /** Сброс сессии без запроса (после смены пароля токены уже инвалидированы) */
  dropSession: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Status>("loading");

  const dropSession = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setStatus("anonymous");
  }, []);

  // Глобальные коды: 401 → /login, 423 → /change-password
  useEffect(() => {
    registerApiHandlers({
      onUnauthorized: () => { dropSession(); router.replace("/login"); },
      onPasswordChangeRequired: () => router.replace("/change-password"),
    });
  }, [dropSession, router]);

  // Восстановление сессии по токену: GET /auth/me
  useEffect(() => {
    let cancelled = false;
    if (!tokenStore.get()) { setStatus("anonymous"); return; }
    api<{ user: User }>("/auth/me", { silent401: true })
      .then((res) => { if (!cancelled) { setUser(res.user); setStatus("authenticated"); } })
      .catch(() => { if (!cancelled) dropSession(); });
    return () => { cancelled = true; };
  }, [dropSession]);

  const login = useCallback(async (loginValue: string, password: string) => {
    const res = await api<LoginResponse>("/auth/login", {
      method: "POST", body: { login: loginValue, password }, silent401: true,
    });
    tokenStore.set(res.token);
    setUser({ ...res.user, must_change_password: res.must_change_password });
    setStatus("authenticated");
    return res;
  }, []);

  const logout = useCallback(async () => {
    try { await api("/auth/logout", { method: "POST", silent401: true }); } catch { /* токен мог устареть */ }
    dropSession();
    router.replace("/login");
  }, [dropSession, router]);

  const value = useMemo(() => ({ user, status, login, logout, dropSession }), [user, status, login, logout, dropSession]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth должен использоваться внутри AuthProvider");
  return ctx;
}
