import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  Package,
  Warehouse as WarehouseIcon,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { AddWarehouseButton } from "@/components/warehouses/warehouse-dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/db";
import { WAREHOUSE_TYPES } from "@/lib/constants";
import { formatMoney, formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function WarehousesPage() {
  const warehouses = await prisma.warehouse.findMany({
    include: { stocks: true },
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
  });

  return (
    <div>
      <PageHeader
        title="Omborlar"
        description="Shaxsiy ombor va Uzum (FBO) qoldiqlari"
      >
        <AddWarehouseButton />
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {warehouses.map((warehouse) => {
          const qty = warehouse.stocks.reduce((sum, s) => sum + s.qty, 0);
          const value = warehouse.stocks.reduce(
            (sum, s) => sum + s.qty * s.avgCost,
            0
          );
          const productCount = warehouse.stocks.filter((s) => s.qty > 0).length;
          const Icon =
            warehouse.type === "FBO"
              ? Boxes
              : warehouse.type === "PERSONAL"
                ? WarehouseIcon
                : Package;

          return (
            <Link key={warehouse.id} href={`/warehouses/${warehouse.id}`}>
              <Card className="card-hover h-full">
                <CardHeader className="flex-row items-start justify-between space-y-0">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle>{warehouse.name}</CardTitle>
                      <CardDescription>
                        {warehouse.address || "Manzil kiritilmagan"}
                      </CardDescription>
                    </div>
                  </div>
                  {warehouse.isDefault ? (
                    <Badge variant="default">Asosiy</Badge>
                  ) : null}
                </CardHeader>
                <CardContent>
                  <Badge variant="secondary" className="mb-4">
                    {WAREHOUSE_TYPES[
                      warehouse.type as keyof typeof WAREHOUSE_TYPES
                    ] ?? warehouse.type}
                  </Badge>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Qoldiq</p>
                      <p className="text-lg font-semibold">
                        {formatNumber(qty)} dona
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Tovar turi</p>
                      <p className="text-lg font-semibold">{productCount}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t pt-3">
                    <span className="text-sm text-muted-foreground">
                      {formatMoney(value)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
                      Batafsil <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
