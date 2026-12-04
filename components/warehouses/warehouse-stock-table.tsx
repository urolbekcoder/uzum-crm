"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Package, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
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
import { EmptyState } from "@/components/shared/empty-state";
import { cn, formatMoney, formatNumber } from "@/lib/utils";

interface StockRow {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  unit: string;
  qty: number;
  avgCost: number;
  minStock: number;
}

export function WarehouseStockTable({
  rows,
  warehouseType,
}: {
  rows: StockRow[];
  warehouseType: string;
}) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter(
      (row) =>
        row.productName.toLowerCase().includes(query) ||
        row.sku.toLowerCase().includes(query)
    );
  }, [rows, search]);

  const totalQty = filtered.reduce((sum, row) => sum + row.qty, 0);
  const totalValue = filtered.reduce((sum, row) => sum + row.qty * row.avgCost, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tovar yoki SKU bo'yicha qidirish..."
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          {warehouseType === "PERSONAL" ? (
            <Link
              href="/documents/new?type=TRANSFER"
              className={buttonVariants({ variant: "outline" })}
            >
              Uzumga jo'natish
            </Link>
          ) : null}
          <Link
            href="/documents/new?type=INVENTORY"
            className={buttonVariants({ variant: "outline" })}
          >
            Inventarizatsiya
          </Link>
        </div>
      </div>

      {filtered.length ? (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tovar</TableHead>
                <TableHead className="text-right">Qoldiq</TableHead>
                <TableHead className="text-right">O'rtacha tannarx</TableHead>
                <TableHead className="text-right">Summa</TableHead>
                <TableHead className="text-right">Holat</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((row) => (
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
                  <TableCell className="text-right font-medium">
                    {formatNumber(row.qty)} {row.unit}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatMoney(row.avgCost)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatMoney(row.qty * row.avgCost)}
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
          <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/30 px-4 py-3 text-sm">
            <span className="text-muted-foreground">
              Jami: {formatNumber(totalQty)} dona
            </span>
            <span className="font-medium">{formatMoney(totalValue)}</span>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={Package}
          title="Qoldiqlar topilmadi"
          description="Bu omborda hali tovar yo'q. Kirim yoki ko'chirish hujjati yarating."
        />
      )}
    </div>
  );
}
