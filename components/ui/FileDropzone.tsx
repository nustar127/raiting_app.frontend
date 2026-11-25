"use client";
import { FileSpreadsheet, UploadCloud, X } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "./cn";

export function FileDropzone({ file, onFile, accept = ".csv,.xlsx" }: { file: File | null; onFile: (f: File | null) => void; accept?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  if (file) {
    return (
      <div className="flex items-center gap-3 rounded-card border border-line bg-white p-4">
        <span className="grid h-10 w-10 place-items-center rounded-ctl bg-primary-soft text-primary"><FileSpreadsheet className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{file.name}</p>
          <p className="text-[13px] text-ink-soft">{(file.size / 1024).toFixed(1)} КБ</p>
        </div>
        <button onClick={() => onFile(null)} aria-label="Убрать файл" className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-app"><X className="h-4 w-4" /></button>
      </div>
    );
  }
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); onFile(e.dataTransfer.files?.[0] ?? null); }}
      onClick={() => ref.current?.click()} role="button" tabIndex={0}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && ref.current?.click()}
      className={cn("flex cursor-pointer flex-col items-center rounded-card border-2 border-dashed px-6 py-10 text-center transition-colors",
        over ? "border-primary bg-primary-soft" : "border-[#CBD0E4] bg-white hover:border-primary hover:bg-primary-soft/40")}
    >
      <UploadCloud className="h-8 w-8 text-primary" />
      <p className="mt-3 text-sm font-semibold text-ink">Перетащите файл сюда или выберите на компьютере</p>
      <p className="mt-1 text-[13px] text-ink-soft">Форматы CSV (UTF-8, разделитель — точка с запятой) и XLSX</p>
      <input ref={ref} type="file" accept={accept} className="hidden" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
    </div>
  );
}
