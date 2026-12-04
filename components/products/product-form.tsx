"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ImageIcon, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { UNITS } from "@/lib/constants";
import { formatMoney } from "@/lib/utils";
import type { ProductOption } from "@/lib/types";

export function ProductForm({
  initial,
  categories,
}: {
  initial?: ProductOption;
  categories: string[];
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    sku: initial?.sku ?? "",
    barcode: initial?.barcode ?? "",
    categoryName: initial?.categoryName ?? "",
    imageUrl: initial?.imageUrl ?? "",
    unit: initial?.unit ?? "dona",
    salePrice: String(initial?.salePrice ?? ""),
    minStock: String(initial?.minStock ?? 5),
    commissionPercent: String(initial?.commissionPercent ?? 15),
    logisticsCost: String(initial?.logisticsCost ?? 0),
    isActive: initial?.isActive ?? true,
  });

  const update = (key: keyof typeof form, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const avgCost =
    initial && initial.totalQty > 0
      ? Math.round(initial.totalCost / initial.totalQty)
      : 0;
  const salePrice = Number(form.salePrice) || 0;
  const commission = Math.round(
    (salePrice * (Number(form.commissionPercent) || 0)) / 100
  );
  const logistics = Number(form.logisticsCost) || 0;
  const estimatedProfit = salePrice - avgCost - commission - logistics;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.sku.trim()) {
      toast.error("Nomi va SKU majburiy");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(
        initial ? `/api/products/${initial.id}` : "/api/products",
        {
          method: initial ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            salePrice: Number(form.salePrice) || 0,
            minStock: Number(form.minStock) || 0,
            commissionPercent: Number(form.commissionPercent) || 0,
            logisticsCost: Number(form.logisticsCost) || 0,
          }),
        }
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(data.error || "Saqlashda xatolik");
        return;
      }
      toast.success(initial ? "Tovar yangilandi" : "Tovar qo'shildi");
      router.push("/products");
      router.refresh();
    } catch {
      toast.error("Server bilan aloqa yo'q");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Asosiy ma'lumotlar</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="name">Tovar nomi *</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                placeholder="Masalan: Erkaklar futbolkasi Premium"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sku">SKU (artikul) *</Label>
              <Input
                id="sku"
                value={form.sku}
                onChange={(event) => update("sku", event.target.value)}
                placeholder="TS-M-001"
                className="font-mono"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="barcode">Shtrix-kod</Label>
              <Input
                id="barcode"
                value={form.barcode}
                onChange={(event) => update("barcode", event.target.value)}
                placeholder="4780000000001"
                className="font-mono"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Kategoriya</Label>
              <Input
                id="category"
                list="category-options"
                value={form.categoryName}
                onChange={(event) => update("categoryName", event.target.value)}
                placeholder="Kiyim"
              />
              <datalist id="category-options">
                {categories.map((category) => (
                  <option key={category} value={category} />
                ))}
              </datalist>
              <p className="text-xs text-muted-foreground">
                Yangi nom yozsangiz, kategoriya avtomatik yaratiladi.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="unit">O'lchov birligi</Label>
              <Select
                id="unit"
                value={form.unit}
                onChange={(event) => update("unit", event.target.value)}
              >
                {UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="imageUrl">Rasm URL</Label>
              <Input
                id="imageUrl"
                value={form.imageUrl}
                onChange={(event) => update("imageUrl", event.target.value)}
                placeholder="https://..."
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => update("isActive", event.target.checked)}
                className="h-4 w-4 accent-indigo-600"
              />
              Faol (sotuvda ko'rinadi)
            </label>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Narx va xarajatlar</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="salePrice">Uzum'dagi sotuv narxi (so'm)</Label>
                <Input
                  id="salePrice"
                  type="number"
                  min={0}
                  value={form.salePrice}
                  onChange={(event) => update("salePrice", event.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="commission">Uzum komissiyasi (%)</Label>
                <Input
                  id="commission"
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  value={form.commissionPercent}
                  onChange={(event) =>
                    update("commissionPercent", event.target.value)
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="logistics">Logistika (1 birlik, so'm)</Label>
                <Input
                  id="logistics"
                  type="number"
                  min={0}
                  value={form.logisticsCost}
                  onChange={(event) =>
                    update("logisticsCost", event.target.value)
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="minStock">Minimal qoldiq chegarasi</Label>
                <Input
                  id="minStock"
                  type="number"
                  min={0}
                  value={form.minStock}
                  onChange={(event) => update("minStock", event.target.value)}
                />
              </div>

              <div className="rounded-lg bg-muted/60 p-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">O'rtacha tannarx</span>
                  <span className="font-medium">{formatMoney(avgCost)}</span>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="text-muted-foreground">Komissiya</span>
                  <span>{formatMoney(commission)}</span>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="text-muted-foreground">Logistika</span>
                  <span>{formatMoney(logistics)}</span>
                </div>
                <div className="mt-2 flex justify-between border-t pt-2 font-medium">
                  <span>Taxminiy sof foyda</span>
                  <span
                    className={
                      estimatedProfit >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }
                  >
                    {formatMoney(estimatedProfit)}
                  </span>
                </div>
                {!initial ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Tannarx kirim hujjati orqali shakllanadi.
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>

          {form.imageUrl ? (
            <Card>
              <CardHeader>
                <CardTitle>Rasm</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex aspect-video items-center justify-center overflow-hidden rounded-lg border bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.imageUrl}
                    alt={form.name}
                    className="h-full w-full object-cover"
                  />
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="flex aspect-video flex-col items-center justify-center gap-2 text-muted-foreground">
                <ImageIcon className="h-8 w-8" />
                <p className="text-sm">Rasm URL kiritilmagan</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link
          href="/products"
          className={buttonVariants({ variant: "outline" })}
        >
          Bekor qilish
        </Link>
        <Button type="submit" disabled={loading}>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {initial ? "O'zgarishlarni saqlash" : "Tovarni qo'shish"}
        </Button>
      </div>
    </form>
  );
}
