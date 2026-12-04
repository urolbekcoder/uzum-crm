import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, History } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ProductForm } from "@/components/products/product-form";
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
import { getCategoryNames, getProductOptions } from "@/lib/queries";
import { getMovementHistory } from "@/lib/services/reports";
import { DOC_TYPES } from "@/lib/constants";
import { cn, formatDate, formatMoney, formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [products, categories] = await Promise.all([
    getProductOptions(true),
    getCategoryNames(),
  ]);
  const product = products.find((item) => item.id === id);
  if (!product) notFound();

  const movements = await getMovementHistory({ productId: id, limit: 100 });

  return (
    <div>
      <PageHeader
        title={product.name}
        description={`${product.sku} · ${product.categoryName ?? "Kategoriyasiz"}`}
      >
        <Link
          href="/products"
          className={buttonVariants({ variant: "outline" })}
        >
          <ArrowLeft className="h-4 w-4" />
          Orqaga
        </Link>
      </PageHeader>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {product.stocks.length ? (
          product.stocks.map((stock) => (
            <Card key={stock.warehouseId} className="p-4">
              <p className="text-sm text-muted-foreground">{stock.warehouseName}</p>
              <p className="mt-1 text-xl font-semibold">
                {formatNumber(stock.qty)} {product.unit}
              </p>
              <p className="text-xs text-muted-foreground">
                Tannarx: {formatMoney(stock.avgCost)} · Summa:{" "}
                {formatMoney(stock.qty * stock.avgCost)}
              </p>
            </Card>
          ))
        ) : (
          <Card className="p-4 sm:col-span-2 lg:col-span-4">
            <p className="text-sm text-muted-foreground">
              Omborda qoldiq yo'q. Kirim hujjati orqali tovar qabul qiling.
            </p>
          </Card>
        )}
      </div>

      <ProductForm initial={product} categories={categories} />

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
            Tovar harakati tarixi
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {movements.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sana</TableHead>
                  <TableHead>Ombor</TableHead>
                  <TableHead className="text-right">Miqdor</TableHead>
                  <TableHead className="text-right">Tannarx</TableHead>
                  <TableHead>Hujjat</TableHead>
                  <TableHead>Izoh</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movements.map((movement) => (
                  <TableRow key={movement.id}>
                    <TableCell>{formatDate(movement.date)}</TableCell>
                    <TableCell>{movement.warehouseName}</TableCell>
                    <TableCell
                      className={cn(
                        "text-right font-medium",
                        movement.qty > 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      )}
                    >
                      {movement.qty > 0 ? "+" : ""}
                      {formatNumber(movement.qty)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatMoney(movement.cost)}
                    </TableCell>
                    <TableCell>
                      {movement.documentNumber ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="font-mono text-xs">
                            {movement.documentNumber}
                          </span>
                          {movement.documentType ? (
                            <Badge variant="secondary">
                              {DOC_TYPES[
                                movement.documentType as keyof typeof DOC_TYPES
                              ]?.label ?? movement.documentType}
                            </Badge>
                          ) : null}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[240px] truncate text-muted-foreground">
                      {movement.note ?? "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="p-6 text-center text-sm text-muted-foreground">
              Hozircha harakatlar yo'q
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
