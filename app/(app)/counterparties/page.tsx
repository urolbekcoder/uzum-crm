import { PageHeader } from "@/components/shared/page-header";
import { CounterpartyManager } from "@/components/counterparties/counterparty-manager";
import { prisma } from "@/lib/db";
import type { CounterpartyRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CounterpartiesPage() {
  const counterparties = await prisma.counterparty.findMany({
    include: {
      documents: { where: { type: "INCOME" }, select: { totalAmount: true } },
      payments: { where: { type: "EXPENSE" }, select: { amount: true } },
    },
    orderBy: { name: "asc" },
  });

  const rows: CounterpartyRow[] = counterparties.map((row) => {
    const purchases = row.documents.reduce((sum, d) => sum + d.totalAmount, 0);
    const paid = row.payments.reduce((sum, p) => sum + p.amount, 0);
    return {
      id: row.id,
      name: row.name,
      phone: row.phone,
      note: row.note,
      isSupplier: row.isSupplier,
      purchases,
      paid,
      debt: purchases - paid,
      purchasesCount: row.documents.length,
    };
  });

  return (
    <div>
      <PageHeader
        title="Kontragentlar"
        description="Ta'minotchilar, xaridlar va qarzdorlik hisobi"
      />
      <CounterpartyManager rows={rows} />
    </div>
  );
}
