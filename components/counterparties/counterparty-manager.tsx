"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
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
import { cn, formatMoney, formatNumber } from "@/lib/utils";
import type { CounterpartyRow } from "@/lib/types";

interface FormState {
  id?: string;
  name: string;
  phone: string;
  note: string;
  isSupplier: boolean;
}

const EMPTY_FORM: FormState = {
  name: "",
  phone: "",
  note: "",
  isSupplier: true,
};

export function CounterpartyManager({ rows }: { rows: CounterpartyRow[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter(
      (row) =>
        row.name.toLowerCase().includes(query) ||
        (row.phone ?? "").toLowerCase().includes(query)
    );
  }, [rows, search]);

  const totalDebt = rows.reduce((sum, row) => sum + Math.max(row.debt, 0), 0);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const openEdit = (row: CounterpartyRow) => {
    setForm({
      id: row.id,
      name: row.name,
      phone: row.phone ?? "",
      note: row.note ?? "",
      isSupplier: row.isSupplier,
    });
    setOpen(true);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) {
      toast.error("Nomini kiriting");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(
        form.id ? `/api/counterparties/${form.id}` : "/api/counterparties",
        {
          method: form.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        toast.error(data.error || "Saqlashda xatolik");
        return;
      }
      toast.success(form.id ? "Kontragent yangilandi" : "Kontragent qo'shildi");
      setOpen(false);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const remove = async (row: CounterpartyRow) => {
    if (!window.confirm(`"${row.name}" o'chirilsinmi?`)) return;
    const response = await fetch(`/api/counterparties/${row.id}`, {
      method: "DELETE",
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      toast.error(data.error || "O'chirishda xatolik");
      return;
    }
    toast.success("Kontragent o'chirildi");
    router.refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Kontragent qidirish..."
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">
            Jami qarz:{" "}
            <b className="text-foreground">{formatMoney(totalDebt)}</b>
          </span>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Yangi kontragent
          </Button>
        </div>
      </div>

      {filtered.length ? (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nomi</TableHead>
                <TableHead>Telefon</TableHead>
                <TableHead className="text-right">Xaridlar</TableHead>
                <TableHead className="text-right">To'langan</TableHead>
                <TableHead className="text-right">Qarz</TableHead>
                <TableHead className="w-[90px] text-right">Amallar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-medium">{row.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {row.purchasesCount} ta kirim
                          {row.note ? ` · ${row.note}` : ""}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {row.phone || "—"}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {formatMoney(row.purchases)}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {formatMoney(row.paid)}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <span
                      className={cn(
                        "font-medium",
                        row.debt > 0
                          ? "text-rose-600 dark:text-rose-400"
                          : row.debt < 0
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-emerald-600 dark:text-emerald-400"
                      )}
                    >
                      {formatMoney(row.debt)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(row)}
                        aria-label="Tahrirlash"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => remove(row)}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="O'chirish"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <EmptyState
          icon={Building2}
          title="Kontragentlar yo'q"
          description="Ta'minotchilarni qo'shing — kirim va to'lovlar shu yerga bog'lanadi."
          action={<Button onClick={openCreate}>Kontragent qo'shish</Button>}
        />
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>
              {form.id ? "Kontragentni tahrirlash" : "Yangi kontragent"}
            </DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cp-name">Nomi *</Label>
              <Input
                id="cp-name"
                value={form.name}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, name: event.target.value }))
                }
                placeholder="Masalan: «Tekstil Trade» MChJ"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cp-phone">Telefon</Label>
              <Input
                id="cp-phone"
                value={form.phone}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, phone: event.target.value }))
                }
                placeholder="+998 90 123 45 67"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cp-note">Izoh</Label>
              <Textarea
                id="cp-note"
                value={form.note}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, note: event.target.value }))
                }
                placeholder="Ixtiyoriy izoh"
                className="min-h-[64px]"
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isSupplier}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    isSupplier: event.target.checked,
                  }))
                }
                className="h-4 w-4 accent-indigo-600"
              />
              Ta'minotchi (kirim hujjatlarida ko'rinadi)
            </label>
            {form.id ? (
              <Badge variant="secondary">
                Xaridlar va to'lovlar o'chirishga to'sqinlik qiladi
              </Badge>
            ) : null}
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
