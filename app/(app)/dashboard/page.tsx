import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Coins,
  PackageCheck,
  ShoppingCart,
  TrendingUp,
  Truck,
  Undo2,
  Wallet,
  Warehouse,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { PeriodPicker } from "@/components/shared/period-picker";
import { SalesChart } from "@/components/dashboard/sales-chart";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getDashboardData } from "@/lib/services/reports";
import {
  formatDate,
  formatMoney,
  formatNumber,
  resolvePeriod,
  strParam,
  toDateInput,
} from "@/lib/utils";
import { ORDER_STATUS, ORDER_STATUS_STYLES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const { from, to, preset } = resolvePeriod({
    from: strParam(params.from),
    to: strParam(params.to),
    preset: strParam(params.preset),
  });

  const data = await getDashboardData(from, to);

  return (
    <div>
      <PageHeader
        title="Bosh panel"
        description={`${formatDate(from)} — ${formatDate(to)} davri ko'rsatkichlari`}
      >
        <PeriodPicker
          from={toDateInput(from)}
          to={toDateInput(to)}
          preset={preset}
        />
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Shaxsiy ombordagi qoldiq"
          value={`${formatNumber(data.personal.qty)} dona`}
          hint={`Tannarx bo'yicha: ${formatMoney(data.personal.cost)}`}
          icon={Warehouse}
        />
        <StatCard
          title="Uzumga jo'natilgan (davr)"
          value={`${formatNumber(data.transferred.qty)} dona`}
          hint={`Tannarx bo'yicha: ${formatMoney(data.transferred.cost)}`}
          icon={Truck}
          tone="info"
        />
        <StatCard
          title="Uzum omboridagi qoldiq"
          value={`${formatNumber(data.fbo.qty)} dona`}
          hint={`Tannarx bo'yicha: ${formatMoney(data.fbo.cost)}`}
          icon={Boxes}
          tone="warning"
        />
        <StatCard
          title="Hisob raqamga tushgan pul"
          value={formatMoney(data.moneyIn)}
          hint="Uzum to'lovlari (davr bo'yicha)"
          icon={Wallet}
          tone="success"
        />
        <StatCard
          title="Kiritilgan kapital"
          value={formatMoney(data.capitalNet)}
          hint={`Kirim: ${formatMoney(data.capitalIn)} · Chiqim: ${formatMoney(
            data.capitalOut
          )}`}
          icon={Coins}
        />
        <StatCard
          title="Sof foyda"
          value={formatMoney(data.profit)}
          hint={`Marja: ${data.margin}% · Tushum: ${formatMoney(data.revenue)}`}
          icon={TrendingUp}
          tone={data.profit >= 0 ? "success" : "danger"}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
            <div>
              <CardTitle>Sotuvlar dinamikasi</CardTitle>
              <CardDescription>
                Kunlik tushum va sof foyda (so'm)
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="info">
                <ShoppingCart className="h-3 w-3" />
                {formatNumber(data.soldQty)} sotilgan
              </Badge>
              <Badge variant="destructive">
                <Undo2 className="h-3 w-3" />
                {formatNumber(data.returnedQty)} vozvrat
              </Badge>
              <Badge variant="secondary">
                {data.ordersCount} buyurtma
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <SalesChart data={data.chart} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>TOP-5 foydali tovar</CardTitle>
            <CardDescription>Davr bo'yicha sof foyda</CardDescription>
          </CardHeader>
          <CardContent>
            {data.topProducts.length ? (
              <div className="space-y-4">
                {data.topProducts.map((product, index) => (
                  <div key={product.productId} className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold text-primary">
                      {index + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{product.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {product.sku} · {formatNumber(product.qty)} dona
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatMoney(product.profit)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatMoney(product.revenue)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Tanlangan davrda sotuvlar yo'q
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Kam qolgan tovarlar
              </CardTitle>
              <CardDescription>Minimal chegaradan past qoldiqlar</CardDescription>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
            >
              Tovarlar <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {data.lowStock.length ? (
              <div className="space-y-3">
                {data.lowStock.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-lg border p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.sku}
                        {item.breakdown.length
                          ? ` · ${item.breakdown
                              .map((b) => `${b.warehouse}: ${b.qty}`)
                              .join(", ")}`
                          : ""}
                      </p>
                    </div>
                    <Badge
                      variant={item.qty <= 0 ? "destructive" : "warning"}
                      className="shrink-0"
                    >
                      {item.qty} / {item.minStock} {item.unit}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Barcha qoldiqlar yetarli darajada
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <PackageCheck className="h-4 w-4 text-primary" />
                Oxirgi sotuvlar
              </CardTitle>
              <CardDescription>Eng yangi buyurtmalar</CardDescription>
            </div>
            <Link
              href="/sales"
              className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
            >
              Barchasi <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {data.recentSales.length ? (
              <div className="space-y-3">
                {data.recentSales.map((sale) => (
                  <Link
                    key={sale.id}
                    href={`/documents/${sale.id}`}
                    className="flex items-center justify-between gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{sale.number}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {formatDate(sale.date)} ·{" "}
                        {sale.productNames.slice(0, 2).join(", ")}
                        {sale.productNames.length > 2 ? "…" : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <Badge
                        className={
                          ORDER_STATUS_STYLES[sale.status] ?? undefined
                        }
                      >
                        {ORDER_STATUS[sale.status as keyof typeof ORDER_STATUS] ??
                          sale.status}
                      </Badge>
                      <span className="text-sm font-medium">
                        {formatMoney(sale.totalAmount)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Hali sotuvlar yo'q
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
