import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Boxes, Warehouse as WarehouseIcon } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { WarehouseStockTable } from "@/components/warehouses/warehouse-stock-table";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { prisma } from "@/lib/db";
import { WAREHOUSE_TYPES } from "@/lib/constants";
import { formatMoney } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function WarehouseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const warehouse = await prisma.warehouse.findUnique({
    where: { id },
    include: {
      stocks: {
        include: { product: true },
        orderBy: { product: { name: "asc" } },
      },
    },
  });

  if (!warehouse) notFound();

  const qty = warehouse.stocks.reduce((sum, s) => sum + s.qty, 0);
  const value = warehouse.stocks.reduce((sum, s) => sum + s.qty * s.avgCost, 0);

  return (
    <div>
      <PageHeader
        title={warehouse.name}
        description={warehouse.address || "Ombor qoldiqlari"}
      >
        <Badge variant="secondary">
          {WAREHOUSE_TYPES[warehouse.type as keyof typeof WAREHOUSE_TYPES] ??
            warehouse.type}
        </Badge>
        <Link
          href="/warehouses"
          className={buttonVariants({ variant: "outline" })}
        >
          <ArrowLeft className="h-4 w-4" />
          Orqaga
        </Link>
      </PageHeader>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Umumiy qoldiq"
          value={`${qty} dona`}
          icon={warehouse.type === "FBO" ? Boxes : WarehouseIcon}
        />
        <StatCard
          title="Tannarx bo'yicha summa"
          value={formatMoney(value)}
          icon={WarehouseIcon}
          tone="success"
        />
        <StatCard
          title="Tovar turlari"
          value={`${warehouse.stocks.filter((s) => s.qty > 0).length} ta`}
          icon={Boxes}
          tone="info"
        />
      </div>

      <WarehouseStockTable
        warehouseType={warehouse.type}
        rows={warehouse.stocks.map((stock) => ({
          id: stock.id,
          productId: stock.productId,
          productName: stock.product.name,
          sku: stock.product.sku,
          unit: stock.product.unit,
          qty: stock.qty,
          avgCost: stock.avgCost,
          minStock: stock.product.minStock,
        }))}
      />
    </div>
  );
}
