import Link from "next/link";
import { Download, FileSpreadsheet } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { PeriodPicker } from "@/components/shared/period-picker";
import { ReportTabs } from "@/components/reports/report-tabs";
import { MonthlyChart } from "@/components/reports/monthly-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getMonthlyDynamics,
  getMovementHistory,
  getProfitReport,
  getStockReport,
} from "@/lib/services/reports";
import { DOC_TYPES } from "@/lib/constants";
import {
  cn,
  formatDate,
  formatMoney,
  formatNumber,
  resolvePeriod,
  strParam,
  toDateInput,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

const TABS = ["profit", "monthly", "stock", "movement"] as const;
type ReportTab = (typeof TABS)[number];

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const requested = strParam(params.tab) ?? "profit";
  const tab: ReportTab = (TABS as readonly string[]).includes(requested)
    ? (requested as ReportTab)
    : "profit";

  const { from, to, preset } = resolvePeriod({
    from: strParam(params.from),
    to: strParam(params.to),
    preset: strParam(params.preset),
  });

  const periodQuery = new URLSearchParams({
    type: tab,
    from: toDateInput(from),
    to: toDateInput(to),
    preset,
  }).toString();

  return (
    <div>
      <PageHeader
        title="Hisobotlar"
        description="Foyda, dinamika, qoldiqlar va tovar harakati tahlili"
      >
        <a
          href={`/api/reports/export?${periodQuery}`}
          className={buttonVariants({ variant: "default" })}
        >
          <Download className="h-4 w-4" />
          Excel'ga eksport
        </a>
      </PageHeader>

      <div className="mb-6 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <ReportTabs
          value={tab}
          from={toDateInput(from)}
          to={toDateInput(to)}
          preset={preset}
        />
        {tab === "profit" || tab === "movement" ? (
          <PeriodPicker
            from={toDateInput(from)}
            to={toDateInput(to)}
            preset={preset}
            basePath="/reports"
            extra={{ tab }}
          />
        ) : null}
      </div>

      {tab === "profit" ? <ProfitReport from={from} to={to} /> : null}
      {tab === "monthly" ? <MonthlyReport /> : null}
      {tab === "stock" ? <StockReport /> : null}
      {tab === "movement" ? <MovementReport from={from} to={to} /> : null}
    </div>
  );
}

async function ProfitReport({ from, to }: { from: Date; to: Date }) {
  const rows = await getProfitReport(from, to);
  const totals = rows.reduce(
    (acc, row) => ({
      qty: acc.qty + row.qty,
      revenue: acc.revenue + row.revenue,
      cost: acc.cost + row.cost,
      commission: acc.commission + row.commission,
      logistics: acc.logistics + row.logistics,
      profit: acc.profit + row.profit,
    }),
    { qty: 0, revenue: 0, cost: 0, commission: 0, logistics: 0, profit: 0 }
  );
  const margin = totals.revenue
    ? Math.round((totals.profit / totals.revenue) * 1000) / 10
    : 0;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2">
          <FileSpreadsheet className="h-4 w-4 text-primary" />
          Tovarlar bo'yicha foyda
        </CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{rows.length} tovar</Badge>
          <Badge variant="info">Tushum: {formatMoney(totals.revenue)}</Badge>
          <Badge variant={totals.profit >= 0 ? "success" : "destructive"}>
            Sof foyda: {formatMoney(totals.profit)} ({margin}%)
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tovar</TableHead>
                <TableHead className="text-right">Sotilgan</TableHead>
                <TableHead className="text-right">Tushum</TableHead>
                <TableHead className="text-right">Tannarx</TableHead>
                <TableHead className="text-right">Komissiya</TableHead>
                <TableHead className="text-right">Logistika</TableHead>
                <TableHead className="text-right">Sof foyda</TableHead>
                <TableHead className="text-right">Marja</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.productId}>
                  <TableCell>
                    <Link
                      href={`/products/${row.productId}`}
                      className="font-medium hover:text-primary hover:underline"
                    >
                      {row.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">{row.sku}</p>
                  </TableCell>
                  <TableCell className="text-right">{formatNumber(row.qty)}</TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {formatMoney(row.revenue)}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap text-muted-foreground">
                    {formatMoney(row.cost)}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap text-muted-foreground">
                    {formatMoney(row.commission)}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap text-muted-foreground">
                    {formatMoney(row.logistics)}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap font-medium">
                    <span
                      className={
                        row.profit >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }
                    >
                      {formatMoney(row.profit)}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">{row.margin}%</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="p-10 text-center text-sm text-muted-foreground">
            Tanlangan davrda sotuvlar yo'q
          </p>
        )}
      </CardContent>
    </Card>
  );
}

async function MonthlyReport() {
  const rows = await getMonthlyDynamics(12);
  const totals = rows.reduce(
    (acc, row) => ({
      revenue: acc.revenue + row.revenue,
      profit: acc.profit + row.profit,
      orders: acc.orders + row.orders,
    }),
    { revenue: 0, profit: 0, orders: 0 }
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>Oxirgi 12 oy dinamikasi</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{totals.orders} buyurtma</Badge>
            <Badge variant="info">Tushum: {formatMoney(totals.revenue)}</Badge>
            <Badge variant={totals.profit >= 0 ? "success" : "destructive"}>
              Sof foyda: {formatMoney(totals.profit)}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <MonthlyChart data={rows} />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Oy</TableHead>
                <TableHead className="text-right">Buyurtma</TableHead>
                <TableHead className="text-right">Tushum</TableHead>
                <TableHead className="text-right">Tannarx</TableHead>
                <TableHead className="text-right">Komissiya</TableHead>
                <TableHead className="text-right">Logistika</TableHead>
                <TableHead className="text-right">Xarajat</TableHead>
                <TableHead className="text-right">Sof foyda</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.key}>
                  <TableCell className="font-medium">{row.label}</TableCell>
                  <TableCell className="text-right">{row.orders}</TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {formatMoney(row.revenue)}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap text-muted-foreground">
                    {formatMoney(row.cost)}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap text-muted-foreground">
                    {formatMoney(row.commission)}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap text-muted-foreground">
                    {formatMoney(row.logistics)}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap text-muted-foreground">
                    {formatMoney(row.expenses)}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap font-medium">
                    <span
                      className={
                        row.profit >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }
                    >
                      {formatMoney(row.profit)}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

async function StockReport() {
  const rows = await getStockReport();
  const totals = rows.reduce(
    (acc, row) => ({ qty: acc.qty + row.qty, total: acc.total + row.total }),
    { qty: 0, total: 0 }
  );

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>Joriy ombor qoldiqlari</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{formatNumber(totals.qty)} dona</Badge>
          <Badge variant="info">Qiymat: {formatMoney(totals.total)}</Badge>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tovar</TableHead>
              <TableHead>Ombor</TableHead>
              <TableHead className="text-right">Qoldiq</TableHead>
              <TableHead className="text-right">Minimal</TableHead>
              <TableHead className="text-right">Tannarx</TableHead>
              <TableHead className="text-right">Summa</TableHead>
              <TableHead className="text-right">Holat</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <Link
                    href={`/products/${row.productId}`}
                    className="font-medium hover:text-primary hover:underline"
                  >
                    {row.productName}
                  </Link>
                  <p className="text-xs text-muted-foreground">{row.sku}</p>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {row.warehouseName}
                </TableCell>
                <TableCell className="text-right font-medium">
                  {formatNumber(row.qty)} {row.unit}
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {row.minStock}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  {formatMoney(row.avgCost)}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  {formatMoney(row.total)}
                </TableCell>
                <TableCell className="text-right">
                  <span
                    className={cn(
                      "text-xs font-medium",
                      row.qty <= 0
                        ? "text-rose-600 dark:text-rose-400"
                        : row.qty <= row.minStock
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-emerald-600 dark:text-emerald-400"
                    )}
                  >
                    {row.qty <= 0
                      ? "Tugagan"
                      : row.qty <= row.minStock
                        ? "Kam qoldi"
                        : "Yetarli"}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

async function MovementReport({ from, to }: { from: Date; to: Date }) {
  const rows = await getMovementHistory({ from, to, limit: 500 });
  const inQty = rows.filter((r) => r.qty > 0).reduce((s, r) => s + r.qty, 0);
  const outQty = rows.filter((r) => r.qty < 0).reduce((s, r) => s + r.qty, 0);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>Tovar harakati ({formatDate(from)} — {formatDate(to)})</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="success">Kirim: +{formatNumber(inQty)}</Badge>
          <Badge variant="destructive">Chiqim: {formatNumber(outQty)}</Badge>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sana</TableHead>
                <TableHead>Tovar</TableHead>
                <TableHead>Ombor</TableHead>
                <TableHead className="text-right">Miqdor</TableHead>
                <TableHead className="text-right">Tannarx</TableHead>
                <TableHead>Hujjat</TableHead>
                <TableHead>Izoh</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="whitespace-nowrap">
                    {formatDate(row.date)}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium">{row.productName}</p>
                    <p className="text-xs text-muted-foreground">{row.sku}</p>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {row.warehouseName}
                  </TableCell>
                  <TableCell
                    className={cn(
                      "text-right font-medium",
                      row.qty > 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    )}
                  >
                    {row.qty > 0 ? "+" : ""}
                    {formatNumber(row.qty)}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {formatMoney(row.cost)}
                  </TableCell>
                  <TableCell>
                    {row.documentNumber ? (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="font-mono text-xs">
                          {row.documentNumber}
                        </span>
                        {row.documentType ? (
                          <Badge variant="secondary">
                            {DOC_TYPES[
                              row.documentType as keyof typeof DOC_TYPES
                            ]?.label ?? row.documentType}
                          </Badge>
                        ) : null}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="max-w-[220px] truncate text-muted-foreground">
                    {row.note ?? "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="p-10 text-center text-sm text-muted-foreground">
            Tanlangan davrda harakatlar yo'q
          </p>
        )}
      </CardContent>
    </Card>
  );
}
