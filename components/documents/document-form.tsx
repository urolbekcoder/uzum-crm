"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  DOC_TYPES,
  ORDER_STATUS,
  ORDER_STATUS_KEYS,
  type DocType,
} from "@/lib/constants";
import { cn, formatMoney, formatNumber, toDateInput } from "@/lib/utils";
import type { ProductOption, WarehouseOption } from "@/lib/types";

interface SaleItemOption {
  productId: string;
  name: string;
  qty: number;
  price: number;
  cost: number;
  commission: number;
}

interface SaleOption {
  id: string;
  number: string;
  date: string;
  totalAmount: number;
  items: SaleItemOption[];
}

interface Row {
  id: number;
  productId: string;
  qty: string;
  price: string;
  commission: string;
  logistics: string;
  actualQty: string;
  cost: string;
}

const emptyRow = (id: number): Row => ({
  id,
  productId: "",
  qty: "1",
  price: "",
  commission: "",
  logistics: "",
  actualQty: "",
  cost: "",
});

export function DocumentForm({
  type,
  products,
  warehouses,
  counterparties,
  sales,
}: {
  type: DocType;
  products: ProductOption[];
  warehouses: WarehouseOption[];
  counterparties: Array<{ id: string; name: string }>;
  sales: SaleOption[];
}) {
  const router = useRouter();
  const personal = warehouses.find((w) => w.type === "PERSONAL");
  const fbo = warehouses.find((w) => w.type === "FBO");

  const [date, setDate] = useState(toDateInput());
  const [comment, setComment] = useState("");
  const [warehouseFromId, setWarehouseFromId] = useState(
    type === "TRANSFER" || type === "WRITE_OFF"
      ? personal?.id ?? ""
      : type === "SALE"
        ? fbo?.id ?? ""
        : ""
  );
  const [warehouseToId, setWarehouseToId] = useState(
    type === "INCOME" || type === "INVENTORY"
      ? personal?.id ?? ""
      : type === "TRANSFER" || type === "RETURN"
        ? fbo?.id ?? ""
        : ""
  );
  const [counterpartyId, setCounterpartyId] = useState("");
  const [status, setStatus] = useState("COMPLETED");
  const [saleId, setSaleId] = useState("");
  const [loading, setLoading] = useState(false);
  const nextId = useRef(2);
  const [rows, setRows] = useState<Row[]>([emptyRow(1)]);

  const productMap = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products]
  );

  const stockOf = (productId: string, warehouseId: string) => {
    const product = productMap.get(productId);
    return (
      product?.stocks.find((stock) => stock.warehouseId === warehouseId)?.qty ??
      0
    );
  };

  const avgCostOf = (productId: string, warehouseId: string) => {
    const product = productMap.get(productId);
    return (
      product?.stocks.find((stock) => stock.warehouseId === warehouseId)
        ?.avgCost ?? 0
    );
  };

  const updateRow = (id: number, patch: Partial<Row>) => {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
  };

  const addRow = () => {
    setRows((prev) => [...prev, emptyRow(nextId.current++)]);
  };

  const removeRow = (id: number) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((row) => row.id !== id) : prev));
  };

  const onProductChange = (row: Row, productId: string) => {
    const product = productMap.get(productId);
    if (!product) {
      updateRow(row.id, { productId: "" });
      return;
    }
    const patch: Partial<Row> = { productId };
    if (type === "SALE" || type === "RETURN") {
      patch.price = String(product.salePrice);
    }
    if (type === "INVENTORY") {
      patch.actualQty = String(
        product.stocks.find((stock) => stock.warehouseId === warehouseToId)
          ?.qty ?? 0
      );
    }
    updateRow(row.id, patch);
  };

  const onSelectSale = (id: string) => {
    setSaleId(id);
    const sale = sales.find((item) => item.id === id);
    if (!sale) {
      setRows([emptyRow(nextId.current++)]);
      setComment("");
      return;
    }
    setRows(
      sale.items.map((item) => ({
        id: nextId.current++,
        productId: item.productId,
        qty: String(item.qty),
        price: String(item.price),
        commission: String(item.commission),
        logistics: "",
        actualQty: "",
        cost: String(item.cost),
      }))
    );
    setComment(`Vozvrat: ${sale.number}`);
  };

  const totals = useMemo(() => {
    let amount = 0;
    let cost = 0;
    let commission = 0;
    let logistics = 0;
    let qty = 0;
    let diff = 0;

    for (const row of rows) {
      const product = productMap.get(row.productId);
      if (!product) continue;
      const q = Number(row.qty) || 0;

      if (type === "INVENTORY") {
        const actual = Number(row.actualQty) || 0;
        const current = stockOf(product.id, warehouseToId);
        const delta = actual - current;
        diff += delta;
        cost += delta * avgCostOf(product.id, warehouseToId);
        continue;
      }

      qty += q;

      if (type === "INCOME") {
        const price = Number(row.price) || 0;
        amount += q * price;
        cost += q * price;
      }

      if (type === "TRANSFER") {
        cost += q * avgCostOf(product.id, warehouseFromId);
      }

      if (type === "SALE") {
        const price = row.price !== "" ? Number(row.price) : product.salePrice;
        const rowAmount = q * price;
        const comm =
          row.commission !== ""
            ? Number(row.commission)
            : Math.round((rowAmount * product.commissionPercent) / 100);
        const logi =
          row.logistics !== ""
            ? Number(row.logistics)
            : product.logisticsCost * q;
        amount += rowAmount;
        cost += q * avgCostOf(product.id, warehouseFromId);
        commission += comm;
        logistics += logi;
      }

      if (type === "RETURN") {
        const price = row.price !== "" ? Number(row.price) : product.salePrice;
        const rowAmount = q * price;
        const comm =
          row.commission !== ""
            ? Number(row.commission)
            : Math.round((rowAmount * product.commissionPercent) / 100);
        amount += rowAmount;
        cost += q * (row.cost !== "" ? Number(row.cost) : avgCostOf(product.id, warehouseToId));
        commission += comm;
      }

      if (type === "WRITE_OFF") {
        cost += q * avgCostOf(product.id, warehouseFromId);
      }
    }

    const profit =
      type === "SALE"
        ? amount - cost - commission - logistics
        : type === "RETURN"
          ? cost + commission - amount
          : type === "WRITE_OFF"
            ? -cost
            : 0;

    return { amount, cost, commission, logistics, profit, qty, diff };
  }, [rows, type, warehouseFromId, warehouseToId, productMap]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const items = rows
      .filter((row) => row.productId)
      .map((row) => {
        const item: Record<string, unknown> = { productId: row.productId };
        if (type === "INVENTORY") {
          item.actualQty = Number(row.actualQty) || 0;
          return item;
        }
        item.qty = Number(row.qty) || 0;
        if (type === "INCOME") item.price = Number(row.price) || 0;
        if (type === "SALE" || type === "RETURN") {
          if (row.price !== "") item.price = Number(row.price);
          if (row.commission !== "") item.commission = Number(row.commission);
          if (type === "SALE" && row.logistics !== "")
            item.logistics = Number(row.logistics);
          if (type === "RETURN" && row.cost !== "")
            item.cost = Number(row.cost);
        }
        return item;
      });

    if (!items.length) {
      toast.error("Kamida bitta tovar tanlang");
      return;
    }

    if (type === "TRANSFER" && !warehouseFromId) {
      toast.error("Qaysi ombordan ko'chirishni tanlang");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          date,
          comment,
          warehouseFromId: ["TRANSFER", "SALE", "WRITE_OFF"].includes(type)
            ? warehouseFromId
            : null,
          warehouseToId: ["INCOME", "TRANSFER", "RETURN", "INVENTORY"].includes(type)
            ? warehouseToId
            : null,
          counterpartyId: type === "INCOME" ? counterpartyId : null,
          status: type === "SALE" ? status : null,
          parentId: type === "RETURN" && saleId ? saleId : null,
          items,
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        document?: { id: string };
      };
      if (!response.ok) {
        toast.error(data.error || "Hujjatni saqlashda xatolik");
        return;
      }
      toast.success("Hujjat yaratildi");
      router.push(`/documents/${data.document?.id}`);
      router.refresh();
    } catch {
      toast.error("Server bilan aloqa yo'q");
    } finally {
      setLoading(false);
    }
  };

  const needsFrom = ["TRANSFER", "SALE", "WRITE_OFF"].includes(type);
  const needsTo = ["INCOME", "TRANSFER", "RETURN", "INVENTORY"].includes(type);

  const showPrice = ["INCOME", "SALE", "RETURN"].includes(type);
  const showCommission = ["SALE", "RETURN"].includes(type);
  const showLogistics = type === "SALE";

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Badge variant="default">{DOC_TYPES[type].label}</Badge>
            Hujjat ma'lumotlari
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2">
            <Label htmlFor="doc-date">Sana</Label>
            <Input
              id="doc-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>

          {needsFrom ? (
            <div className="space-y-2">
              <Label htmlFor="from-warehouse">
                {type === "SALE" ? "Sotuv ombori" : "Manba ombor"}
              </Label>
              <Select
                id="from-warehouse"
                value={warehouseFromId}
                onChange={(event) => setWarehouseFromId(event.target.value)}
              >
                <option value="">Tanlang...</option>
                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          {needsTo ? (
            <div className="space-y-2">
              <Label htmlFor="to-warehouse">Qabul qiluvchi ombor</Label>
              <Select
                id="to-warehouse"
                value={warehouseToId}
                onChange={(event) => setWarehouseToId(event.target.value)}
              >
                <option value="">Tanlang...</option>
                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          {type === "INCOME" ? (
            <div className="space-y-2">
              <Label htmlFor="supplier">Ta'minotchi</Label>
              <Select
                id="supplier"
                value={counterpartyId}
                onChange={(event) => setCounterpartyId(event.target.value)}
              >
                <option value="">Tanlanmagan</option>
                {counterparties.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          {type === "SALE" ? (
            <div className="space-y-2">
              <Label htmlFor="sale-status">Buyurtma statusi</Label>
              <Select
                id="sale-status"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                {ORDER_STATUS_KEYS.filter((key) => key !== "RETURNED").map(
                  (key) => (
                    <option key={key} value={key}>
                      {ORDER_STATUS[key]}
                    </option>
                  )
                )}
              </Select>
            </div>
          ) : null}

          {type === "RETURN" ? (
            <div className="space-y-2 lg:col-span-2">
              <Label htmlFor="source-sale">Qaysi sotuvdan qaytmoqda?</Label>
              <Select
                id="source-sale"
                value={saleId}
                onChange={(event) => onSelectSale(event.target.value)}
              >
                <option value="">Qo'lda kiritish</option>
                {sales.map((sale) => (
                  <option key={sale.id} value={sale.id}>
                    {sale.number} · {new Date(sale.date).toLocaleDateString("uz-UZ")} ·{" "}
                    {formatMoney(sale.totalAmount)}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          <div className="space-y-2 sm:col-span-2 lg:col-span-4">
            <Label htmlFor="doc-comment">Izoh</Label>
            <Textarea
              id="doc-comment"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Hujjat bo'yicha qo'shimcha ma'lumot"
              className="min-h-[64px]"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>Tovarlar</CardTitle>
          <Button type="button" variant="outline" size="sm" onClick={addRow}>
            <Plus className="h-4 w-4" />
            Qator qo'shish
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="hidden grid-cols-12 gap-2 px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground sm:grid">
            <div className={type === "SALE" ? "col-span-4" : "col-span-5"}>
              Tovar
            </div>
            {type === "INVENTORY" ? (
              <>
                <div className="col-span-2 text-right">Tizimda</div>
                <div className="col-span-2 text-right">Haqiqiy</div>
                <div className="col-span-2 text-right">Farq</div>
              </>
            ) : (
              <>
                <div className="col-span-1 text-right">Soni</div>
                {showPrice ? (
                  <div className="col-span-2 text-right">
                    {type === "INCOME" ? "Kelish narxi" : "Sotuv narxi"}
                  </div>
                ) : null}
                {showCommission ? (
                  <div className="col-span-2 text-right">Komissiya</div>
                ) : null}
                {showLogistics ? (
                  <div className="col-span-2 text-right">Logistika</div>
                ) : null}
                {!showPrice && !showCommission && !showLogistics ? (
                  <div className="col-span-4 text-right">Mavjud qoldiq</div>
                ) : null}
              </>
            )}
            <div className="col-span-1" />
          </div>

          {rows.map((row) => {
            const product = productMap.get(row.productId);
            const available =
              type === "TRANSFER" || type === "WRITE_OFF"
                ? stockOf(row.productId, warehouseFromId)
                : type === "SALE"
                  ? stockOf(row.productId, warehouseFromId)
                  : stockOf(row.productId, warehouseToId);
            const qty = Number(row.qty) || 0;
            const insufficient =
              (type === "TRANSFER" || type === "SALE" || type === "WRITE_OFF") &&
              row.productId &&
              qty > available;
            const current =
              type === "INVENTORY"
                ? stockOf(row.productId, warehouseToId)
                : 0;
            const actual = Number(row.actualQty) || 0;
            const delta = actual - current;

            return (
              <div
                key={row.id}
                className="grid grid-cols-2 gap-2 rounded-lg border p-3 sm:grid-cols-12 sm:items-center sm:gap-2 sm:rounded-none sm:border-0 sm:border-b sm:p-2 sm:last:border-0"
              >
                <div
                  className={cn(
                    "col-span-2",
                    type === "SALE" ? "sm:col-span-4" : "sm:col-span-5"
                  )}
                >
                  <Label className="mb-1 block text-xs sm:hidden">Tovar</Label>
                  <Select
                    value={row.productId}
                    onChange={(event) => onProductChange(row, event.target.value)}
                    className="h-9"
                  >
                    <option value="">Tovar tanlang...</option>
                    {products.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.sku})
                      </option>
                    ))}
                  </Select>
                  {product && insufficient ? (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                      Mavjud: {available} {product.unit} — yetarli emas!
                    </p>
                  ) : null}
                </div>

                {type === "INVENTORY" ? (
                  <>
                    <div className="sm:col-span-2">
                      <Label className="mb-1 block text-xs sm:hidden">
                        Tizimda
                      </Label>
                      <div className="flex h-9 items-center justify-end rounded-md bg-muted px-2 text-sm">
                        {current}
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <Label className="mb-1 block text-xs sm:hidden">
                        Haqiqiy
                      </Label>
                      <Input
                        type="number"
                        min={0}
                        value={row.actualQty}
                        onChange={(event) =>
                          updateRow(row.id, { actualQty: event.target.value })
                        }
                        className="h-9 text-right"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Label className="mb-1 block text-xs sm:hidden">Farq</Label>
                      <div
                        className={cn(
                          "flex h-9 items-center justify-end rounded-md px-2 text-sm font-medium",
                          delta > 0
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : delta < 0
                              ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                              : "bg-muted text-muted-foreground"
                        )}
                      >
                        {delta > 0 ? "+" : ""}
                        {delta}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="sm:col-span-1">
                      <Label className="mb-1 block text-xs sm:hidden">Soni</Label>
                      <Input
                        type="number"
                        min={1}
                        value={row.qty}
                        onChange={(event) =>
                          updateRow(row.id, { qty: event.target.value })
                        }
                        className="h-9 text-right"
                      />
                    </div>

                    {showPrice ? (
                      <div className="sm:col-span-2">
                        <Label className="mb-1 block text-xs sm:hidden">
                          {type === "INCOME" ? "Kelish narxi" : "Sotuv narxi"}
                        </Label>
                        <Input
                          type="number"
                          min={0}
                          value={row.price}
                          onChange={(event) =>
                            updateRow(row.id, { price: event.target.value })
                          }
                          placeholder={
                            product ? String(product.salePrice) : "0"
                          }
                          className="h-9 text-right"
                        />
                      </div>
                    ) : null}

                    {showCommission ? (
                      <div className="sm:col-span-2">
                        <Label className="mb-1 block text-xs sm:hidden">
                          Komissiya
                        </Label>
                        <Input
                          type="number"
                          min={0}
                          value={row.commission}
                          onChange={(event) =>
                            updateRow(row.id, { commission: event.target.value })
                          }
                          placeholder={
                            product && qty
                              ? String(
                                  Math.round(
                                    (product.salePrice *
                                      qty *
                                      product.commissionPercent) /
                                      100
                                  )
                                )
                              : "avto"
                          }
                          className="h-9 text-right"
                        />
                      </div>
                    ) : null}

                    {showLogistics ? (
                      <div className="sm:col-span-2">
                        <Label className="mb-1 block text-xs sm:hidden">
                          Logistika
                        </Label>
                        <Input
                          type="number"
                          min={0}
                          value={row.logistics}
                          onChange={(event) =>
                            updateRow(row.id, { logistics: event.target.value })
                          }
                          placeholder={
                            product && qty
                              ? String(product.logisticsCost * qty)
                              : "avto"
                          }
                          className="h-9 text-right"
                        />
                      </div>
                    ) : null}

                    {!showPrice && !showCommission && !showLogistics ? (
                      <div className="sm:col-span-4">
                        <Label className="mb-1 block text-xs sm:hidden">
                          Mavjud qoldiq
                        </Label>
                        <div className="flex h-9 items-center justify-end rounded-md bg-muted px-2 text-sm">
                          {available} {product?.unit ?? "dona"}
                        </div>
                      </div>
                    ) : null}
                  </>
                )}

                <div className="col-span-2 flex justify-end sm:col-span-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeRow(row.id)}
                    className="text-muted-foreground hover:text-destructive"
                    aria-label="Qatorni o'chirish"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm sm:grid-cols-4">
            {type === "INCOME" ? (
              <>
                <div>
                  <p className="text-xs text-muted-foreground">Jami miqdor</p>
                  <p className="font-semibold">{formatNumber(totals.qty)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Summa</p>
                  <p className="font-semibold">{formatMoney(totals.amount)}</p>
                </div>
              </>
            ) : null}

            {type === "TRANSFER" ? (
              <>
                <div>
                  <p className="text-xs text-muted-foreground">Jami miqdor</p>
                  <p className="font-semibold">{formatNumber(totals.qty)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Tannarx</p>
                  <p className="font-semibold">{formatMoney(totals.cost)}</p>
                </div>
              </>
            ) : null}

            {type === "SALE" ? (
              <>
                <div>
                  <p className="text-xs text-muted-foreground">Tushum</p>
                  <p className="font-semibold">{formatMoney(totals.amount)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Tannarx</p>
                  <p className="font-semibold">{formatMoney(totals.cost)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Komissiya + logistika
                  </p>
                  <p className="font-semibold">
                    {formatMoney(totals.commission + totals.logistics)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Sof foyda</p>
                  <p
                    className={cn(
                      "font-semibold",
                      totals.profit >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    )}
                  >
                    {formatMoney(totals.profit)}
                  </p>
                </div>
              </>
            ) : null}

            {type === "RETURN" ? (
              <>
                <div>
                  <p className="text-xs text-muted-foreground">Qaytarish summasi</p>
                  <p className="font-semibold">{formatMoney(totals.amount)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Tannarx</p>
                  <p className="font-semibold">{formatMoney(totals.cost)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Komissiya</p>
                  <p className="font-semibold">{formatMoney(totals.commission)}</p>
                </div>
              </>
            ) : null}

            {type === "WRITE_OFF" ? (
              <>
                <div>
                  <p className="text-xs text-muted-foreground">Jami miqdor</p>
                  <p className="font-semibold">{formatNumber(totals.qty)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Zarar</p>
                  <p className="font-semibold text-rose-600 dark:text-rose-400">
                    {formatMoney(totals.cost)}
                  </p>
                </div>
              </>
            ) : null}

            {type === "INVENTORY" ? (
              <>
                <div>
                  <p className="text-xs text-muted-foreground">Farq (dona)</p>
                  <p className="font-semibold">
                    {totals.diff > 0 ? "+" : ""}
                    {formatNumber(totals.diff)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Farq summasi</p>
                  <p className="font-semibold">{formatMoney(totals.cost)}</p>
                </div>
              </>
            ) : null}
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Link
              href="/documents"
              className={buttonVariants({ variant: "outline" })}
            >
              Bekor qilish
            </Link>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Hujjatni saqlash
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
