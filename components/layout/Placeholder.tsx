import { Construction } from "lucide-react";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { PageHeader } from "../ui/PageHeader";

export function Placeholder({ title, description }: { title: string; description: string }) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <Card><EmptyState icon={Construction} title="Раздел в разработке" text="Этот экран появится на следующих этапах." /></Card>
    </>
  );
}
