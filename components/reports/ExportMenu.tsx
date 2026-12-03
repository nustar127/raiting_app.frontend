"use client";
import {
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api";
import { EXPORT_FORMATS, type ExportFormat } from "@/lib/reports";

interface Props {
  disabled?: boolean;
  onExport: (format: ExportFormat) => Promise<void>;
  onPrint: () => void;
}

export function ExportMenu({ disabled, onExport, onPrint }: Props) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const run = async (format: ExportFormat) => {
    setOpen(false);
    setBusy(true);
    try {
      await onExport(format);
      toast({
        type: "success",
        title: "Файл сформирован",
        text: "Загрузка начнётся автоматически.",
      });
    } catch (e) {
      toast({
        type: "error",
        title: "Не удалось выгрузить отчёт",
        text: e instanceof ApiError ? e.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div ref={box} className="no-print flex items-center gap-2">
      <Button
        variant="outline"
        icon={Printer}
        disabled={disabled}
        onClick={onPrint}
      >
        Печать
      </Button>
      <div className="relative">
        <Button
          icon={Download}
          loading={busy}
          disabled={disabled}
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={open}
        >
          Экспорт
          <ChevronDown className="h-4 w-4" />
        </Button>
        {open && (
          <div
            role="menu"
            className="absolute right-0 top-[calc(100%+8px)] z-20 w-52 rounded-card border border-line bg-white p-1.5 shadow-pop [animation:pop-in_.15s]"
          >
            {EXPORT_FORMATS.map((f) => (
              <button
                key={f.id}
                role="menuitem"
                onClick={() => run(f.id)}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-ink hover:bg-app"
              >
                {f.id === "pdf" ? (
                  <FileText className="h-4 w-4 text-ink-soft" />
                ) : (
                  <FileSpreadsheet className="h-4 w-4 text-ink-soft" />
                )}
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
