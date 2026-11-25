import Link from "next/link";
import { ShieldOff } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata = { title: "Нет доступа — МРС БГУИР" };

export default function Forbidden() {
  return (
    <div className="grid min-h-screen place-items-center bg-app p-6">
      <div className="rounded-card border border-line bg-white shadow-card">
        <EmptyState icon={ShieldOff} title="Недостаточно прав" text="Недостаточно прав для выполнения операции."
          action={<Link href="/" className="inline-flex h-10 items-center rounded-ctl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover">На главную</Link>} />
      </div>
    </div>
  );
}
