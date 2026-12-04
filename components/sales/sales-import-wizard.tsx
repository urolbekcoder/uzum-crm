"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  RotateCcw,
  Upload,
} from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import {
  guessColumn,
  normalizeDate,
  normalizeNumber,
  parseSheetFile,
} from "@/lib/client-excel";
import { formatMoney } from "@/lib/utils";

type Target =
  | "date"
  | "sku"
  | "qty"
  | "price"
  | "orderId"
  | "commission"
  | "logistics";

const TARGETS: Array<{
  key: Target;
  label: string;
  required: boolean;
  candidates: string[];
  hint: string;
}> = [
  {
    key: "date",
    label: "Sana",
    required: true,
    candidates: ["дата", "sana", "date"],
    hint: "Buyurtma sanasi",
  },
  {
    key: "sku",
    label: "SKU / artikul",
    required: true,
    candidates: ["sku", "artikul", "артикул", "код товара"],
    hint: "Katalogdagi SKU bilan mos keladi",
  },
  {
    key: "qty",
    label: "Soni",
    required: true,
    candidates: ["количество", "soni", "qty", "quantity", "дона"],
    hint: "Sotilgan dona",
  },
  {
    key: "price",
    label: "Sotuv narxi",
    required: true,
    candidates: ["цена", "narx", "price", "сумма", "summa"],
    hint: "1 birlik sotuv narxi",
  },
  {
    key: "orderId",
    label: "Buyurtma raqami",
    required: false,
    candidates: ["номер заказа", "buyurtma raqami", "order id", "orderid", "заказ №"],
    hint: "Takror importni bloklash uchun",
  },
  {
    key: "commission",
    label: "Uzum komissiyasi",
    required: false,
    candidates: ["комиссия", "komissiya", "commission"],
    hint: "Bo'sh bo'lsa avtomatik hisoblanadi",
  },
  {
    key: "logistics",
    label: "Logistika",
    required: false,
    candidates: ["логистика", "logistika", "доставка", "delivery"],
    hint: "Bo'sh bo'lsa avtomatik hisoblanadi",
  },
];

interface ImportResult {
  importedOrders: number;
  importedRows: number;
  skippedOrders: number;
  errors: string[];
}

export function SalesImportWizard() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Array<Record<string, unknown>>>([]);
  const [mapping, setMapping] = useState<Record<Target, string>>({
    date: "",
    sku: "",
    qty: "",
    price: "",
    orderId: "",
    commission: "",
    logistics: "",
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const mappedRows = useMemo(() => {
    if (!rawRows.length || !mapping.sku) return [];
    return rawRows
      .map((row) => ({
        orderId: mapping.orderId ? String(row[mapping.orderId] ?? "").trim() : "",
        date: mapping.date ? normalizeDate(row[mapping.date]) : "",
        sku: String(row[mapping.sku] ?? "").trim(),
        qty: mapping.qty ? normalizeNumber(row[mapping.qty]) : 0,
        price: mapping.price ? normalizeNumber(row[mapping.price]) : 0,
        commission: mapping.commission
          ? normalizeNumber(row[mapping.commission])
          : undefined,
        logistics: mapping.logistics
          ? normalizeNumber(row[mapping.logistics])
          : undefined,
      }))
      .filter((row) => row.sku && row.qty > 0);
  }, [rawRows, mapping]);

  const requiredReady = Boolean(
    mapping.date && mapping.sku && mapping.qty && mapping.price
  );

  const reset = () => {
    setStep(1);
    setFileName("");
    setHeaders([]);
    setRawRows([]);
    setResult(null);
    setMapping({
      date: "",
      sku: "",
      qty: "",
      price: "",
      orderId: "",
      commission: "",
      logistics: "",
    });
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = await parseSheetFile(file);
      if (!parsed.rows.length) {
        toast.error("Faylda ma'lumot topilmadi");
        return;
      }
      const auto: Record<Target, string> = {
        date: "",
        sku: "",
        qty: "",
        price: "",
        orderId: "",
        commission: "",
        logistics: "",
      };
      for (const target of TARGETS) {
        auto[target.key] =
          guessColumn(parsed.headers, target.candidates) ?? "";
      }
      setHeaders(parsed.headers);
      setRawRows(parsed.rows);
      setMapping(auto);
      setFileName(file.name);
      setStep(2);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Faylni o'qishda xatolik"
      );
    }
  };

  const submit = async () => {
    if (!mappedRows.length) {
      toast.error("Import qilish uchun mos qatorlar topilmadi");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/sales/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName, rows: mappedRows }),
      });
      const data = (await response.json()) as ImportResult & { error?: string };
      if (!response.ok) {
        toast.error(data.error || "Importda xatolik");
        return;
      }
      setResult({
        importedOrders: data.importedOrders,
        importedRows: data.importedRows,
        skippedOrders: data.skippedOrders,
        errors: data.errors ?? [],
      });
      setStep(3);
      toast.success(`${data.importedOrders} buyurtma import qilindi`);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {[1, 2, 3].map((value) => (
          <div key={value} className="flex items-center gap-2">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                step >= value
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {value}
            </span>
            <span
              className={
                step >= value ? "font-medium" : "text-muted-foreground"
              }
            >
              {value === 1 ? "Fayl" : value === 2 ? "Ustunlar" : "Natija"}
            </span>
            {value < 3 ? <span className="text-muted-foreground">→</span> : null}
          </div>
        ))}
      </div>

      {step === 1 ? (
        <Card>
          <CardHeader>
            <CardTitle>Uzum hisobotini yuklash</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-10 text-center">
              <FileSpreadsheet className="mb-3 h-10 w-10 text-muted-foreground" />
              <p className="font-medium">Excel yoki CSV faylni tanlang</p>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Uzum Seller kabinetidan yuklab olingan sotuvlar hisoboti. Ustunlar
                keyingi qadamda moslashtiriladi.
              </p>
              <Input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="mt-4 max-w-sm"
                onChange={(event) => onFile(event.target.files?.[0])}
              />
            </div>
            <div className="rounded-lg bg-muted/60 p-4 text-sm text-muted-foreground">
              <p className="font-medium text-foreground">Muhim:</p>
              <ul className="mt-1 list-inside list-disc space-y-1">
                <li>Har bir qator uchun SKU katalogdagi tovar bilan mos kelishi kerak.</li>
                <li>Buyurtma raqami bo'lsa, takroriy import avtomatik bloklanadi.</li>
                <li>Fayl hash'i saqlanadi — bir xil faylni ikki marta import qilib bo'lmaydi.</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {step === 2 ? (
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Ustunlarni moslashtirish</CardTitle>
              <Badge variant="secondary">
                {fileName} · {rawRows.length} qator
              </Badge>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {TARGETS.map((target) => (
                <div key={target.key} className="space-y-2">
                  <Label>
                    {target.label}
                    {target.required ? (
                      <span className="ml-1 text-destructive">*</span>
                    ) : null}
                  </Label>
                  <Select
                    value={mapping[target.key]}
                    onChange={(event) =>
                      setMapping((prev) => ({
                        ...prev,
                        [target.key]: event.target.value,
                      }))
                    }
                  >
                    <option value="">— tanlanmagan —</option>
                    {headers.map((header) => (
                      <option key={header} value={header}>
                        {header}
                      </option>
                    ))}
                  </Select>
                  <p className="text-xs text-muted-foreground">{target.hint}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ko'rinish (birinchi 5 qator)</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-auto scrollbar-thin">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                      <th className="px-3 py-2">Sana</th>
                      <th className="px-3 py-2">Buyurtma</th>
                      <th className="px-3 py-2">SKU</th>
                      <th className="px-3 py-2 text-right">Soni</th>
                      <th className="px-3 py-2 text-right">Narx</th>
                      <th className="px-3 py-2 text-right">Komissiya</th>
                      <th className="px-3 py-2 text-right">Logistika</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mappedRows.slice(0, 5).map((row, index) => (
                      <tr key={index} className="border-b last:border-0">
                        <td className="px-3 py-2">{row.date || "—"}</td>
                        <td className="px-3 py-2">{row.orderId || "—"}</td>
                        <td className="px-3 py-2 font-mono text-xs">{row.sku}</td>
                        <td className="px-3 py-2 text-right">{row.qty}</td>
                        <td className="px-3 py-2 text-right">
                          {formatMoney(row.price)}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {row.commission ? formatMoney(row.commission) : "avto"}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {row.logistics ? formatMoney(row.logistics) : "avto"}
                        </td>
                      </tr>
                    ))}
                    {!mappedRows.length ? (
                      <tr>
                        <td colSpan={7} className="px-3 py-6 text-center text-muted-foreground">
                          Majburiy ustunlarni tanlang
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button variant="outline" onClick={reset}>
              Boshqatan boshlash
            </Button>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                {mappedRows.length} qator importga tayyor
              </span>
              <Button
                onClick={submit}
                disabled={!requiredReady || !mappedRows.length || loading}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                Import qilish
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {step === 3 && result ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              Import natijasi
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border p-4">
                <p className="text-xs text-muted-foreground">Buyurtmalar</p>
                <p className="text-2xl font-semibold">{result.importedOrders}</p>
              </div>
              <div className="rounded-lg border p-4">
                <p className="text-xs text-muted-foreground">Tovar qatorlari</p>
                <p className="text-2xl font-semibold">{result.importedRows}</p>
              </div>
              <div className="rounded-lg border p-4">
                <p className="text-xs text-muted-foreground">
                  O'tkazib yuborilgan
                </p>
                <p className="text-2xl font-semibold">{result.skippedOrders}</p>
              </div>
            </div>

            {result.errors.length ? (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4">
                <p className="flex items-center gap-2 text-sm font-medium text-amber-700 dark:text-amber-400">
                  <AlertCircle className="h-4 w-4" />
                  Ogohlantirishlar ({result.errors.length})
                </p>
                <ul className="mt-2 max-h-52 space-y-1 overflow-auto text-xs text-muted-foreground">
                  {result.errors.map((error, index) => (
                    <li key={index}>• {error}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Link
                href="/sales"
                className={buttonVariants({ variant: "default" })}
              >
                Sotuvlarga o'tish
              </Link>
              <Button variant="outline" onClick={reset}>
                <RotateCcw className="h-4 w-4" />
                Yana import qilish
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
