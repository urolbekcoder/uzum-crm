import { Coins, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { FinanceManager } from "@/components/finance/finance-manager";
import { prisma } from "@/lib/db";
import { getFinanceSummary } from "@/lib/services/finance";
import { formatMoney } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function FinancePage() {
  const [operations, summary, counterparties] = await Promise.all([
    prisma.financeOperation.findMany({
      include: { counterparty: { select: { name: true } } },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 300,
    }),
    getFinanceSummary(),
    prisma.counterparty.findMany({
      where: { isSupplier: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div>
      <PageHeader
        title="Moliya"
        description="Uzum to'lovlari, xarajatlar, kapital va kassa harakatlari"
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Joriy balans"
          value={formatMoney(summary.balance)}
          hint="Kapital + tushum − xarajat (barcha vaqt)"
          icon={Wallet}
          tone={summary.balance >= 0 ? "success" : "danger"}
        />
        <StatCard
          title="Uzum to'lovlari"
          value={formatMoney(summary.payouts)}
          hint="Hisob raqamga tushgan jami"
          icon={TrendingUp}
          tone="info"
        />
        <StatCard
          title="Xarajatlar"
          value={formatMoney(summary.expenses)}
          hint="Barcha kategoriyalar bo'yicha"
          icon={TrendingDown}
          tone="danger"
        />
        <StatCard
          title="Sof kapital"
          value={formatMoney(summary.capitalNet)}
          hint={`Kirim: ${formatMoney(summary.capitalIn)} · Chiqim: ${formatMoney(
            summary.capitalOut
          )}`}
          icon={Coins}
        />
      </div>

      <FinanceManager
        operations={operations.map((operation) => ({
          id: operation.id,
          type: operation.type,
          category: operation.category,
          amount: operation.amount,
          account: operation.account,
          date: operation.date.toISOString(),
          note: operation.note,
          counterparty: operation.counterparty?.name ?? null,
        }))}
        counterparties={counterparties}
      />
    </div>
  );
}
