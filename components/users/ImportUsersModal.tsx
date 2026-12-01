"use client";
import { Download, FileDown } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { Modal } from "@/components/ui/Overlay";
import { useToast } from "@/components/ui/Toast";
import { ApiError, api, downloadFile } from "@/lib/api";
import { ROLE_NAMES } from "@/lib/format";
import type { RoleCode } from "@/lib/types";
import { downloadCredentialsCsv, type ImportResult } from "@/lib/users";

interface Props {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
}

const STATUS = {
  success: { tone: "success", text: "Импорт выполнен" },
  partial: { tone: "warning", text: "Импорт выполнен частично" },
  failed: { tone: "danger", text: "Импорт не выполнен" },
} as const;

export function ImportUsersModal({ open, onClose, onImported }: Props) {
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);

  useEffect(() => {
    if (open) {
      setFile(null);
      setError(null);
      setResult(null);
      setLoading(false);
    }
  }, [open]);

  const template = async (format: "csv" | "xlsx") => {
    try {
      await downloadFile(
        "/import/users/template",
        { format },
        `users-template.${format}`,
      );
    } catch (e) {
      toast({
        type: "error",
        title: "Не удалось скачать шаблон",
        text: e instanceof ApiError ? e.message : undefined,
      });
    }
  };

  const upload = async () => {
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    setLoading(true);
    setError(null);
    try {
      const res = await api<ImportResult>("/import/users", {
        method: "POST",
        form,
      });
      setResult(res);
      if (res.saved > 0) onImported();
    } catch (e) {
      setError(
        e instanceof ApiError
          ? (e.fieldError("file") ?? e.message)
          : "Не удалось загрузить файл.",
      );
    } finally {
      setLoading(false);
    }
  };

  const roleName = (code: string) => ROLE_NAMES[code as RoleCode] ?? code;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Импорт пользователей"
      width={720}
      footer={
        result ? (
          <Button onClick={onClose}>Закрыть</Button>
        ) : (
          <>
            <Button variant="outline" onClick={onClose}>
              Отмена
            </Button>
            <Button onClick={upload} loading={loading} disabled={!file}>
              Загрузить
            </Button>
          </>
        )
      }
    >
      {!result ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-ctl bg-app p-4">
            <p className="text-sm text-ink-soft">
              Заполните шаблон: роль, ФИО и данные, зависящие от роли.
            </p>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                icon={FileDown}
                onClick={() => template("csv")}
              >
                Шаблон CSV
              </Button>
              <Button
                size="sm"
                variant="outline"
                icon={FileDown}
                onClick={() => template("xlsx")}
              >
                Шаблон XLSX
              </Button>
            </div>
          </div>
          <FileDropzone
            file={file}
            onFile={(f) => {
              setFile(f);
              setError(null);
            }}
          />
          {error && (
            <div
              role="alert"
              className="rounded-ctl border border-[#F7C6CE] bg-danger-bg px-4 py-3 text-sm text-danger-fg"
            >
              {error}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone={STATUS[result.status].tone} dot>
              {STATUS[result.status].text}
            </Badge>
            <span className="text-sm text-ink-soft">
              Создано: <b className="text-ink">{result.saved}</b> · Ошибок:{" "}
              <b className="text-ink">{result.failed}</b>
            </span>
          </div>

          {result.errors.length > 0 && (
            <section>
              <h3 className="mb-2 text-sm font-semibold text-ink">Ошибки</h3>
              <div className="max-h-56 overflow-auto rounded-card border border-line">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-[#FAFBFD] text-xs uppercase tracking-wide text-ink-soft">
                    <tr>
                      <th className="px-4 py-2.5">Строка</th>
                      <th className="px-4 py-2.5">Поле</th>
                      <th className="px-4 py-2.5">Сообщение</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.errors.map((e, i) => (
                      <tr key={i} className="border-t border-line">
                        <td className="px-4 py-2.5 font-mono">{e.row}</td>
                        <td className="px-4 py-2.5 font-mono text-[13px]">
                          {e.field ?? "—"}
                        </td>
                        <td className="px-4 py-2.5 text-danger">{e.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {result.created.length > 0 && (
            <section>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink">
                  Созданные учётные записи
                </h3>
                <Button
                  size="sm"
                  icon={Download}
                  onClick={() =>
                    downloadCredentialsCsv(
                      result.created.map((c) => ({
                        ...c,
                        role: roleName(c.role),
                      })),
                      "import-uchetnye-dannye.csv",
                    )
                  }
                >
                  Скачать CSV с паролями
                </Button>
              </div>
              <p className="mb-2 text-[13px] text-warning-fg">
                Пароли показываются один раз. Скачайте файл до закрытия окна.
              </p>
              <div className="max-h-56 overflow-auto rounded-card border border-line">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-[#FAFBFD] text-xs uppercase tracking-wide text-ink-soft">
                    <tr>
                      <th className="px-4 py-2.5">ФИО</th>
                      <th className="px-4 py-2.5">Роль</th>
                      <th className="px-4 py-2.5">Логин</th>
                      <th className="px-4 py-2.5">Пароль</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.created.map((c) => (
                      <tr key={c.row} className="border-t border-line">
                        <td className="px-4 py-2.5">{c.full_name}</td>
                        <td className="px-4 py-2.5">{roleName(c.role)}</td>
                        <td className="px-4 py-2.5 font-mono text-[13px]">
                          {c.login}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[13px]">
                          {c.temporary_password}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </Modal>
  );
}
