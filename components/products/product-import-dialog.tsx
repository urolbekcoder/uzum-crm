"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import {
  Dialog,
  DialogBody,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  guessColumn,
  normalizeNumber,
  parseSheetFile,
} from "@/lib/client-excel";

const FIELDS: Array<{ key: string; candidates: string[] }> = [
  { key: "name", candidates: ["nomi", "name", "tovar", "товар", "наименование"] },
  { key: "sku", candidates: ["sku", "artikul", "артикул"] },
  { key: "barcode", candidates: ["shtrix", "barcode", "штрих"] },
  { key: "category", candidates: ["kategoriya", "категория", "category"] },
  { key: "unit", candidates: ["birlik", "unit", "ед"] },
  { key: "salePrice", candidates: ["sotuv narxi", "narx", "price", "цена"] },
  { key: "minStock", candidates: ["minimal", "min"] },
  { key: "commissionPercent", candidates: ["komissiya", "commission"] },
  { key: "logisticsCost", candidates: ["logistika", "logistics", "доставка"] },
];

interface MappedRow {
  name: string;
  sku: string;
  barcode: string;
  category: string;
  unit: string;
  salePrice: number;
  minStock: number;
  commissionPercent: number;
  logisticsCost: number;
}

export function ProductImportDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [rows, setRows] = useState<MappedRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [loading, setLoading] = useState(false);

  const reset = () => {
    setRows([]);
    setFileName("");
    setLoading(false);
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = await parseSheetFile(file);
      if (!parsed.rows.length) {
        toast.error("Faylda ma'lumot topilmadi");
        return;
      }
      const columns: Record<string, string | undefined> = {};
      for (const field of FIELDS) {
        columns[field.key] = guessColumn(parsed.headers, field.candidates);
      }
      if (!columns.name || !columns.sku) {
        toast.error("Ustunlarda 'Nomi' va 'SKU' topilmadi");
        return;
      }
      const mapped = parsed.rows
        .map((row) => ({
          name: String(row[columns.name!] ?? "").trim(),
          sku: String(row[columns.sku!] ?? "").trim(),
          barcode: columns.barcode
            ? String(row[columns.barcode] ?? "").trim()
            : "",
          category: columns.category
            ? String(row[columns.category] ?? "").trim()
            : "",
          unit: columns.unit ? String(row[columns.unit] ?? "").trim() : "dona",
          salePrice: columns.salePrice
            ? normalizeNumber(row[columns.salePrice])
            : 0,
          minStock: columns.minStock ? normalizeNumber(row[columns.minStock]) : 5,
          commissionPercent: columns.commissionPercent
            ? normalizeNumber(row[columns.commissionPercent])
            : 0,
          logisticsCost: columns.logisticsCost
            ? normalizeNumber(row[columns.logisticsCost])
            : 0,
        }))
        .filter((row) => row.name && row.sku);

      if (!mapped.length) {
        toast.error("Mos keladigan qatorlar topilmadi");
        return;
      }
      setRows(mapped);
      setFileName(file.name);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Faylni o'qishda xatolik"
      );
    }
  };

  const submit = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/products/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
      });
      const data = (await response.json()) as {
        error?: string;
        created?: number;
        updated?: number;
        skipped?: number;
      };
      if (!response.ok) {
        toast.error(data.error || "Importda xatolik");
        return;
      }
      toast.success(
        `Import tugadi: ${data.created ?? 0} yangi, ${data.updated ?? 0} yangilandi, ${
          data.skipped ?? 0
        } o'tkazib yuborildi`
      );
      router.refresh();
      onOpenChange(false);
      reset();
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = () => {
    const worksheet = XLSX.utils.json_to_sheet([
      {
        Nomi: "Namuna tovar",
        SKU: "SKU-001",
        "Shtrix-kod": "4780000000001",
        Kategoriya: "Kiyim",
        "O'lchov birligi": "dona",
        "Sotuv narxi": 100000,
        "Minimal qoldiq": 5,
        "Komissiya %": 15,
        Logistika: 10000,
      },
    ]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Tovarlar");
    const buffer = XLSX.write(workbook, { type: "array", bookType: "xlsx" });
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "tovarlar_shablon.xlsx";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        onOpenChange(value);
        if (!value) reset();
      }}
      className="max-w-2xl"
    >
      <DialogHeader>
        <DialogTitle>Excel'dan tovarlar importi</DialogTitle>
        <DialogDescription>
          Faylda kamida <b>Nomi</b> va <b>SKU</b> ustunlari bo'lishi kerak.
          Mavjud SKU'lar yangilanadi, yangilari qo'shiladi.
        </DialogDescription>
      </DialogHeader>

      <DialogBody className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(event) => onFile(event.target.files?.[0])}
          />
          <Button variant="outline" onClick={downloadTemplate}>
            <Download className="h-4 w-4" />
            Shablon
          </Button>
        </div>

        {rows.length ? (
          <div className="rounded-lg border">
            <div className="flex items-center gap-2 border-b bg-muted/40 px-3 py-2 text-sm">
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              <span className="font-medium">{fileName}</span>
              <span className="ml-auto text-muted-foreground">
                {rows.length} qator
              </span>
            </div>
            <div className="max-h-64 overflow-auto scrollbar-thin">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-card">
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="px-3 py-2">Nomi</th>
                    <th className="px-3 py-2">SKU</th>
                    <th className="px-3 py-2 text-right">Narx</th>
                    <th className="px-3 py-2 text-right">Qoldiq</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 20).map((row, index) => (
                    <tr key={`${row.sku}-${index}`} className="border-b last:border-0">
                      <td className="px-3 py-2">{row.name}</td>
                      <td className="px-3 py-2 font-mono text-xs">{row.sku}</td>
                      <td className="px-3 py-2 text-right">
                        {row.salePrice.toLocaleString("ru-RU")}
                      </td>
                      <td className="px-3 py-2 text-right">{row.minStock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length > 20 ? (
              <p className="border-t px-3 py-2 text-xs text-muted-foreground">
                Va yana {rows.length - 20} qator...
              </p>
            ) : null}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
            <Upload className="mb-2 h-6 w-6" />
            Faylni tanlang yoki shablonni yuklab oling
          </div>
        )}
      </DialogBody>

      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Bekor qilish
        </Button>
        <Button onClick={submit} disabled={!rows.length || loading}>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
          Import qilish ({rows.length})
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
