"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import {
  ACCOUNTS,
  EXPENSE_CATEGORIES,
  FINANCE_TYPES,
} from "@/lib/constants";
import { cn, formatDate, formatMoney, toDateInput } from "@/lib/utils";
import type { FinanceRow } from "@/lib/types";

const TYPE_STYLES: Record<string, string> = {
  PAYOUT: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  EXPENSE: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
  CAPITAL_IN: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  CAPITAL_OUT: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
};

const INCOME_TYPES = ["PAYOUT", "CAPITAL_IN"];

export function FinanceManager({
  operations,
  counterparties,
}: {
  operations: FinanceRow[];
  counterparties: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("ALL");
  const [form, setForm] = useState({
    type: "PAYOUT",
    category: "",
    amount: "",
    account: "BANK",
    date: toDateInput(),
    note: "",
    counterpartyId: "",
  });

  const filtered = useMemo(
    () =>
      filter === "ALL"
        ? operations
        : operations.filter((operation) => operation.type === filter),
    [operations, filter]
  );

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!amount || amount <= 0) {
      toast.error("Summani kiriting");
      return;
    }
    if (form.type === "EXPENSE" && form.category === "SUPPLIER_PAYMENT" && !form.counterpartyId) {
      toast.error("Ta'minotchini tanlang");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          amount,
          category: form.type === "EXPENSE" ? form.category : null,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(data.error || "Saqlashda xatolik");
        return;
      }
      toast.success("Operatsiya qo'shildi");
      setOpen(false);
      setForm({
        type: "PAYOUT",
        category: "",
        amount: "",
        account: "BANK",
        date: toDateInput(),
        note: "",
        counterpartyId: "",
      });
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const remove = async (operation: FinanceRow) => {
    if (!window.confirm("Operatsiya o'chirilsinmi?")) return;
    const response = await fetch(`/api/finance/${operation.id}`, {
      method: "DELETE",
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      toast.error(data.error || "O'chirishda xatolik");
      return;
    }
    toast.success("Operatsiya o'chirildi");
    router.refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={filter}
          onChange={setFilter}
          items={[
            { value: "ALL", label: "Barchasi" },
            ...Object.entries(FINANCE_TYPES).map(([value, label]) => ({
              value,
              label,
            })),
          ]}
        />
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          Operatsiya qo'shish
        </Button>
      </div>

      {filtered.length ? (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sana</TableHead>
                <TableHead>Turi</TableHead>
                <TableHead>Kategoriya / izoh</TableHead>
                <TableHead>Hisob</TableHead>
                <TableHead className="text-right">Summa</TableHead>
                <TableHead className="w-[60px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((operation) => {
                const isIncome = INCOME_TYPES.includes(operation.type);
                return (
                  <TableRow key={operation.id}>
                    <TableCell className="whitespace-nowrap">
                      {formatDate(operation.date)}
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          "inline-flex rounded-md border px-2 py-0.5 text-xs font-medium",
                          TYPE_STYLES[operation.type] ?? ""
                        )}
                      >
                        {FINANCE_TYPES[operation.type as keyof typeof FINANCE_TYPES] ??
                          operation.type}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-[280px]">
                      <p className="truncate">
                        {operation.category
                          ? EXPENSE_CATEGORIES[
                              operation.category as keyof typeof EXPENSE_CATEGORIES
                            ] ?? operation.category
                          : "—"}
                      </p>
                      {operation.note || operation.counterparty ? (
                        <p className="truncate text-xs text-muted-foreground">
                          {[operation.note, operation.counterparty]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {ACCOUNTS[operation.account as keyof typeof ACCOUNTS] ??
                        operation.account}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-right font-medium whitespace-nowrap",
                        isIncome
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      )}
                    >
                      {isIncome ? "+" : "−"}
                      {formatMoney(operation.amount)}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => remove(operation)}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="O'chirish"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <EmptyState
          icon={Plus}
          title="Operatsiyalar yo'q"
          description="Uzum to'lovi, xarajat yoki kapital harakatini qo'shing."
          action={<Button onClick={() => setOpen(true)}>Operatsiya qo'shish</Button>}
        />
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>Yangi moliyaviy operatsiya</DialogTitle>
          </DialogHeader>
          <DialogBody className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label>Operatsiya turi</Label>
              <Select
                value={form.type}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    type: event.target.value,
                    category: "",
                  }))
                }
              >
                {Object.entries(FINANCE_TYPES).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>

            {form.type === "EXPENSE" ? (
              <div className="space-y-2 sm:col-span-2">
                <Label>Xarajat kategoriyasi</Label>
                <Select
                  value={form.category}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      category: event.target.value,
                    }))
                  }
                >
                  <option value="">Tanlanmagan</option>
                  {Object.entries(EXPENSE_CATEGORIES).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}

            {form.type === "EXPENSE" &&
            form.category === "SUPPLIER_PAYMENT" ? (
              <div className="space-y-2 sm:col-span-2">
                <Label>Ta'minotchi</Label>
                <Select
                  value={form.counterpartyId}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      counterpartyId: event.target.value,
                    }))
                  }
                >
                  <option value="">Tanlang...</option>
                  {counterparties.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}

            <div className="space-y-2">
              <Label>Summa (so'm)</Label>
              <Input
                type="number"
                min={1}
                value={form.amount}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, amount: event.target.value }))
                }
                placeholder="0"
              />
            </div>

            <div className="space-y-2">
              <Label>Sana</Label>
              <Input
                type="date"
                value={form.date}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, date: event.target.value }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label>Hisob</Label>
              <Select
                value={form.account}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, account: event.target.value }))
                }
              >
                {Object.entries(ACCOUNTS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label>Izoh</Label>
              <Textarea
                value={form.note}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, note: event.target.value }))
                }
                placeholder="Ixtiyoriy izoh"
                className="min-h-[64px]"
              />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Bekor qilish
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Saqlash
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </div>
  );
}
