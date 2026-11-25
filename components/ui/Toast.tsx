"use client";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type ToastType = "success" | "error";
interface Toast { id: number; type: ToastType; title: string; text?: string }
const ToastContext = createContext<(t: Omit<Toast, "id">) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s, { ...t, id }]);
    setTimeout(() => setItems((s) => s.filter((x) => x.id !== id)), 5000);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-[60] flex w-[360px] max-w-[calc(100vw-2rem)] flex-col gap-3" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className="pointer-events-auto flex gap-3 rounded-card border border-line bg-white p-4 shadow-pop [animation:pop-in_.18s]">
            {t.type === "success" ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success-fg" /> : <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">{t.title}</p>
              {t.text && <p className="mt-0.5 text-[13px] text-ink-soft">{t.text}</p>}
            </div>
            <button onClick={() => setItems((s) => s.filter((x) => x.id !== t.id))} aria-label="Закрыть уведомление" className="text-ink-faint hover:text-ink"><X className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
export const useToast = () => useContext(ToastContext);
