import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-app p-6">
      <div className="rounded-card border border-line bg-white shadow-card">
        <EmptyState icon={SearchX} title="Страница не найдена" text="Такой страницы нет или она была перемещена."
          action={<Link href="/" className="inline-flex h-10 items-center rounded-ctl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover">На главную</Link>} />
      </div>
    </div>
  );
}
