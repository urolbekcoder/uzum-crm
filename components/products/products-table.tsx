"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Download,
  ImageIcon,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { ProductImportDialog } from "@/components/products/product-import-dialog";
import { cn, formatMoney, formatNumber } from "@/lib/utils";
import type { ProductOption } from "@/lib/types";

export function ProductsTable({
  products,
  categories,
}: {
  products: ProductOption[];
  categories: string[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      if (!showArchived && !product.isActive) return false;
      if (category && product.categoryName !== category) return false;
      if (onlyLow && product.totalQty > product.minStock) return false;
      if (!query) return true;
      return (
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        (product.barcode ?? "").toLowerCase().includes(query)
      );
    });
  }, [products, search, category, onlyLow, showArchived]);

  const remove = async (product: ProductOption) => {
    if (
      !window.confirm(
        `"${product.name}" tovarini o'chirmoqchimisiz? Harakat tarixi mavjud bo'lsa arxivlanadi.`
      )
    ) {
      return;
    }
    const response = await fetch(`/api/products/${product.id}`, {
      method: "DELETE",
    });
    const data = (await response.json()) as { error?: string; message?: string };
    if (!response.ok) {
      toast.error(data.error || "O'chirishda xatolik");
      return;
    }
    toast.success(data.message || "Tovar o'chirildi");
    router.refresh();
  };

  const avgCost = (product: ProductOption) =>
    product.totalQty > 0 ? Math.round(product.totalCost / product.totalQty) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Nomi, SKU yoki shtrix-kod bo'yicha qidirish..."
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="w-[180px]"
          >
            <option value="">Barcha kategoriyalar</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>

          <label className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm">
            <input
              type="checkbox"
              checked={onlyLow}
              onChange={(event) => setOnlyLow(event.target.checked)}
              className="h-4 w-4 accent-indigo-600"
            />
            Kam qoldiq
          </label>

          <label className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(event) => setShowArchived(event.target.checked)}
              className="h-4 w-4 accent-indigo-600"
            />
            Arxiv
          </label>

          <Button variant="outline" onClick={() => setImportOpen(true)}>
            <Upload className="h-4 w-4" />
            Import
          </Button>

          <a
            href="/api/products/export"
            className={buttonVariants({ variant: "outline" })}
          >
            <Download className="h-4 w-4" />
            Eksport
          </a>

          <Link
            href="/products/new"
            className={buttonVariants({ variant: "default" })}
          >
            <Plus className="h-4 w-4" />
            Yangi tovar
          </Link>
        </div>
      </div>

      {filtered.length ? (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[240px]">Tovar</TableHead>
                <TableHead>Kategoriya</TableHead>
                <TableHead className="text-right">Qoldiq</TableHead>
                <TableHead className="text-right">Tannarx</TableHead>
                <TableHead className="text-right">Sotuv narxi</TableHead>
                <TableHead className="text-right">Marja</TableHead>
                <TableHead className="w-[90px] text-right">Amallar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((product) => {
                const cost = avgCost(product);
                const margin =
                  product.salePrice > 0
                    ? Math.round(
                        ((product.salePrice - cost) / product.salePrice) * 1000
                      ) / 10
                    : 0;
                const personal = product.stocks
                  .filter((stock) => stock.warehouseType === "PERSONAL")
                  .reduce((sum, stock) => sum + stock.qty, 0);
                const fbo = product.stocks
                  .filter((stock) => stock.warehouseType === "FBO")
                  .reduce((sum, stock) => sum + stock.qty, 0);

                return (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                          {product.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/products/${product.id}`}
                            className="line-clamp-1 font-medium hover:text-primary hover:underline"
                          >
                            {product.name}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {product.sku}
                            {product.barcode ? ` · ${product.barcode}` : ""}
                            {!product.isActive ? " · Arxiv" : ""}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {product.categoryName ? (
                        <Badge variant="secondary">{product.categoryName}</Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="font-medium">
                        {formatNumber(product.totalQty)} {product.unit}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Shaxsiy: {personal} · FBO: {fbo}
                      </div>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {formatMoney(cost)}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {formatMoney(product.salePrice)}
                    </TableCell>
                    <TableCell className="text-right">
                      <span
                        className={cn(
                          "font-medium",
                          margin >= 30
                            ? "text-emerald-600 dark:text-emerald-400"
                            : margin > 0
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-rose-600 dark:text-rose-400"
                        )}
                      >
                        {margin}%
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/products/${product.id}`}
                          className={buttonVariants({
                            variant: "ghost",
                            size: "icon",
                          })}
                          aria-label="Tahrirlash"
                        >
                          <Pencil className="h-4 w-4" />
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => remove(product)}
                          aria-label="O'chirish"
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <EmptyState
          icon={Package}
          title="Tovarlar topilmadi"
          description="Filtrlarni o'zgartiring yoki yangi tovar qo'shing."
          action={
            <Link
              href="/products/new"
              className={buttonVariants({ variant: "default" })}
            >
              <Plus className="h-4 w-4" />
              Yangi tovar
            </Link>
          }
        />
      )}

      <ProductImportDialog open={importOpen} onOpenChange={setImportOpen} />
    </div>
  );
}
