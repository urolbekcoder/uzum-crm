import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SalesImportWizard } from "@/components/sales/sales-import-wizard";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default function SalesImportPage() {
  return (
    <div>
      <PageHeader
        title="Sotuvlar importi"
        description="Uzum Seller kabinetidan yuklangan Excel/CSV hisobotni import qilish"
      >
        <Link href="/sales" className={buttonVariants({ variant: "outline" })}>
          <ArrowLeft className="h-4 w-4" />
          Orqaga
        </Link>
      </PageHeader>

      <SalesImportWizard />
    </div>
  );
}
