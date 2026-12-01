"use client";
import { AlertTriangle, Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Overlay";
import { useToast } from "@/components/ui/Toast";
import { downloadCredentialsCsv, type Credentials } from "@/lib/users";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  fullName: string;
  roleName: string;
  credentials: Credentials | null;
}

export function CredentialsModal({
  open,
  onClose,
  title,
  fullName,
  roleName,
  credentials,
}: Props) {
  const toast = useToast();
  if (!credentials) return null;

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ type: "success", title: "Скопировано" });
    } catch {
      toast({ type: "error", title: "Не удалось скопировать" });
    }
  };

  const Row = ({ label, value }: { label: string; value: string }) => (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="text-[13px] text-ink-soft">{label}</p>
        <p className="truncate font-mono text-[15px] font-semibold text-ink">
          {value}
        </p>
      </div>
      <button
        onClick={() => copy(value)}
        aria-label={`Скопировать: ${label}`}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-ink-soft hover:bg-primary-soft hover:text-primary"
      >
        <Copy className="h-4 w-4" />
      </button>
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      width={480}
      footer={
        <>
          <Button
            variant="outline"
            icon={Download}
            onClick={() =>
              downloadCredentialsCsv(
                [{ full_name: fullName, role: roleName, ...credentials }],
                `${credentials.login}.csv`,
              )
            }
          >
            Скачать CSV
          </Button>
          <Button onClick={onClose}>Готово</Button>
        </>
      }
    >
      <p className="mb-4 text-sm text-ink-soft">
        <b className="text-ink">{fullName}</b> · {roleName}
      </p>
      <div className="divide-y divide-line rounded-card border border-line">
        <Row label="Логин" value={credentials.login} />
        <Row label="Временный пароль" value={credentials.temporary_password} />
      </div>
      <div className="mt-4 flex items-start gap-2.5 rounded-ctl border border-[#F6DDB0] bg-warning-bg px-4 py-3 text-sm text-warning-fg">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        Пароль показывается один раз. Передайте его пользователю: при первом
        входе система попросит задать новый.
      </div>
    </Modal>
  );
}
