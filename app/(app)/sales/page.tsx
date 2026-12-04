import Link from "next/link";
import type { Prisma } from "@prisma/client";
import {
  ArrowRight,
  Plus,
  ShoppingCart,
  TrendingUp,
  Undo2,
  Upload,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { SaleStatusSelect } from "@/components/documents/sale-status-select";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { prisma } from "@/lib/db";
import { ORDER_STATUS, ORDER_STATUS_STYLES } from "@/lib/constants";
import {
  endOfDay,
  formatDate,
  formatMoney,
  formatNumber,
  parseDateInput,
  strParam,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const status = strParam(params.status) ?? "";
  const q = strParam(params.q)?.trim() ?? "";
  const from = strParam(params.from);
  const to = strParam(params.to);

  const dateFilter =
    from || to
      ? {
          ...(from ? { gte: parseDateInput(from) } : {}),
          ...(to ? { lte: endOfDay(parseDateInput(to)) } : {}),
        }
      : undefined;

  const where: Prisma.DocumentWhereInput = { type: "SALE" };
  if (status) where.status = status;
  if (dateFilter) where.date = dateFilter;
  if (q) {
    where.OR = [
      { number: { contains: q } },
      { items: { some: { product: { name: { contains: q } } } } },
    ];
  }

  const [sales, returns] = await Promise.all([
    prisma.document.findMany({
      where,
      include: {
        items: { include: { product: { select: { name: true } } } },
        warehouseFrom: { select: { name: true } },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 300,
    }),
    prisma.document.findMany({
      where: {
        type: "RETURN",
        ...(dateFilter ? { date: dateFilter } : {}),
      },
      include: { items: true },
    }),
  ]);

  const soldQty = sales.reduce(
    (sum, sale) => sum + sale.items.reduce((s, item) => s + item.qty, 0),
    0
  );
  const grossRevenue = sales.reduce((sum, sale) => sum + sale.totalAmount, 0);
  const returnsAmount = returns.reduce((sum, doc) => sum + doc.totalAmount, 0);
  const returnsQty = returns.reduce(
    (sum, doc) => sum + doc.items.reduce((s, item) => s + item.qty, 0),
    0
  );
  const netRevenue = grossRevenue - returnsAmount;
  const grossProfit = sales.reduce((sum, sale) => sum + sale.profit, 0);
  const returnsProfit = returns.reduce((sum, doc) => sum + doc.profit, 0);
  const netProfit = grossProfit + returnsProfit;

  return (
    <div>
      <PageHeader
        title="Sotuvlar va buyurtmalar"
        description="Uzum buyurtmalari, foyda hisobi va vozvratlar"
      >
        <Link
          href="/sales/import"
          className={buttonVariants({ variant: "outline" })}
        >
          <Upload className="h-4 w-4" />
          Excel import
        </Link>
        <Link
          href="/documents/new?type=SALE"
          className={buttonVariants({ variant: "default" })}
        >
          <Plus className="h-4 w-4" />
          Yangi sotuv
        </Link>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Buyurtmalar"
          value={formatNumber(sales.length)}
          hint={`${formatNumber(soldQty)} dona sotilgan`}
          icon={ShoppingCart}
        />
        <StatCard
          title="Sof tushum"
          value={formatMoney(netRevenue)}
          hint={`Vozvrat: -${formatMoney(returnsAmount)}`}
          icon={Wallet}
          tone="info"
        />
        <StatCard
          title="Sof foyda"
          value={formatMoney(netProfit)}
          hint="Tannarx, komissiya va logistika ayirilgan"
          icon={TrendingUp}
          tone={netProfit >= 0 ? "success" : "danger"}
        />
        <StatCard
          title="Vozvratlar"
          value={formatNumber(returns.length)}
          hint={`${formatNumber(returnsQty)} dona qaytarilgan`}
          icon={Undo2}
          tone="danger"
        />
      </div>

      <form
        method="get"
        className="my-4 flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4"
      >
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Qidirish</Label>
          <Input
            name="q"
            defaultValue={q}
            placeholder="Buyurtma raqami yoki tovar"
            className="w-[220px]"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Status</Label>
          <Select name="status" defaultValue={status} className="w-[170px]">
            <option value="">Barchasi</option>
            {Object.entries(ORDER_STATUS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Dan</Label>
          <Input type="date" name="from" defaultValue={from ?? ""} className="w-[150px]" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Gacha</Label>
          <Input type="date" name="to" defaultValue={to ?? ""} className="w-[150px]" />
        </div>
        <Button type="submit" variant="outline">
          Filtrlash
        </Button>
        {status || q || from || to ? (
          <Link
            href="/sales"
            className="text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            Tozalash
          </Link>
        ) : null}
      </form>

      {sales.length ? (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Buyurtma</TableHead>
                <TableHead>Tovar</TableHead>
                <TableHead className="text-right">Soni</TableHead>
                <TableHead className="text-right">Summa</TableHead>
                <TableHead className="text-right">Komissiya</TableHead>
                <TableHead className="text-right">Logistika</TableHead>
                <TableHead className="text-right">Sof foyda</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[50px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {sales.map((sale) => {
                const qty = sale.items.reduce((sum, item) => sum + item.qty, 0);
                const names = sale.items.map((item) => item.product.name);
                return (
                  <TableRow key={sale.id}>
                    <TableCell>
                      <Link
                        href={`/documents/${sale.id}`}
                        className="font-mono text-xs font-medium hover:text-primary hover:underline"
                      >
                        {sale.number}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatDate(sale.date)} · {sale.channel ?? "FBO"}
                      </p>
                    </TableCell>
                    <TableCell className="max-w-[260px]">
                      <p className="truncate">{names[0] ?? "—"}</p>
                      {names.length > 1 ? (
                        <p className="text-xs text-muted-foreground">
                          +{names.length - 1} ta tovar
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-right">{qty}</TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {formatMoney(sale.totalAmount)}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap text-muted-foreground">
                      {formatMoney(sale.commission)}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap text-muted-foreground">
                      {formatMoney(sale.logistics)}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <span
                        className={
                          sale.profit >= 0
                            ? "font-medium text-emerald-600 dark:text-emerald-400"
                            : "font-medium text-rose-600 dark:text-rose-400"
                        }
                      >
                        {formatMoney(sale.profit)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <SaleStatusSelect
                        id={sale.id}
                        status={sale.status ?? "COMPLETED"}
                      />
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/documents/${sale.id}`}
                        className={buttonVariants({
                          variant: "ghost",
                          size: "icon",
                        })}
                        aria-label="Batafsil"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <EmptyState
          icon={ShoppingCart}
          title="Sotuvlar topilmadi"
          description="Filtrlarni o'zgartiring, yangi sotuv yarating yoki Uzum hisobotini import qiling."
          action={
            <Link
              href="/sales/import"
              className={buttonVariants({ variant: "default" })}
            >
              <Upload className="h-4 w-4" />
              Excel import
            </Link>
          }
        />
      )}
    </div>
  );
}
