"use client";
import { X } from "lucide-react";
import { useEffect, useId, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "./Button";
import { cn } from "./cn";

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);
}

export function Modal({ open, onClose, title, children, footer, width = 520 }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; width?: number;
}) {
  const id = useId();
  useEscape(open, onClose);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 bg-[#0F1535]/55 [animation:fade-in_.15s]" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby={id} style={{ maxWidth: width }}
        className="relative flex max-h-[90vh] w-full flex-col rounded-card bg-white shadow-pop [animation:pop-in_.18s]">
        <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
          <h2 id={id} className="text-xl font-bold text-ink">{title}</h2>
          <button onClick={onClose} aria-label="Закрыть" className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-app"><X className="h-5 w-5" /></button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-3 border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>, document.body);
}

export function ConfirmDialog({ open, onClose, onConfirm, title, text, confirmLabel = "Подтвердить", danger, loading }: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string; text: ReactNode;
  confirmLabel?: string; danger?: boolean; loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} width={440}
      footer={<><Button variant="outline" onClick={onClose}>Отмена</Button>
        <Button variant={danger ? "danger" : "primary"} loading={loading} onClick={onConfirm}>{confirmLabel}</Button></>}>
      <p className="text-sm leading-relaxed text-ink-soft">{text}</p>
    </Modal>
  );
}

export function Drawer({ open, onClose, title, children, side = "right", width = 420, className }: {
  open: boolean; onClose: () => void; title?: string; children: ReactNode; side?: "left" | "right"; width?: number; className?: string;
}) {
  useEscape(open, onClose);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-[#0F1535]/55 [animation:fade-in_.15s]" onClick={onClose} />
      <aside style={{ width }} role="dialog" aria-modal="true"
        className={cn("absolute top-0 flex h-full max-w-full flex-col bg-white shadow-pop", className,
          side === "right" ? "right-0 [animation:slide-left_.22s]" : "left-0 [animation:slide-right_.22s]")}>
        {title && (
          <div className="flex items-center justify-between border-b border-line px-6 py-4">
            <h2 className="text-xl font-bold text-ink">{title}</h2>
            <button onClick={onClose} aria-label="Закрыть" className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-app"><X className="h-5 w-5" /></button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </aside>
    </div>, document.body);
}
