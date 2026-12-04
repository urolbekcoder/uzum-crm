import { guard, handleError } from "@/lib/api";
import { createWorkbook, xlsxResponse } from "@/lib/excel";
import {
  getMonthlyDynamics,
  getMovementHistory,
  getProfitReport,
  getStockReport,
} from "@/lib/services/reports";
import { resolvePeriod, strParam, formatDate } from "@/lib/utils";
import { DOC_TYPES } from "@/lib/constants";

export const dynamic = "force-dynamic";

/** Hisobotlarni Excel'ga eksport qilish */
export async function GET(request: Request) {
  const denied = await guard();
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") ?? "profit";
    const { from, to } = resolvePeriod({
      from: strParam(searchParams.get("from") ?? undefined),
      to: strParam(searchParams.get("to") ?? undefined),
      preset: strParam(searchParams.get("preset") ?? undefined) ?? "month",
    });

    const stamp = `${formatDate(from).replace(/\./g, "-")}_${formatDate(to).replace(/\./g, "-")}`;

    if (type === "profit") {
      const rows = await getProfitReport(from, to);
      const workbook = createWorkbook([
        {
          name: "Tovar foydasi",
          rows: rows.map((row) => ({
            Tovar: row.name,
            SKU: row.sku,
            "Sotilgan (dona)": row.qty,
            Tushum: row.revenue,
            Tannarx: row.cost,
            Komissiya: row.commission,
            Logistika: row.logistics,
            "Sof foyda": row.profit,
            "Marja %": row.margin,
          })),
        },
      ]);
      return xlsxResponse(workbook, `tovar_foydasi_${stamp}.xlsx`);
    }

    if (type === "monthly") {
      const rows = await getMonthlyDynamics(12);
      const workbook = createWorkbook([
        {
          name: "Oylik dinamika",
          rows: rows.map((row) => ({
            Oy: row.label,
            Buyurtmalar: row.orders,
            Tushum: row.revenue,
            Tannarx: row.cost,
            Komissiya: row.commission,
            Logistika: row.logistics,
            "Boshqa xarajatlar": row.expenses,
            "Sof foyda": row.profit,
          })),
        },
      ]);
      return xlsxResponse(workbook, `oylik_dinamika_${stamp}.xlsx`);
    }

    if (type === "stock") {
      const rows = await getStockReport();
      const workbook = createWorkbook([
        {
          name: "Ombor qoldiqlari",
          rows: rows.map((row) => ({
            Tovar: row.productName,
            SKU: row.sku,
            Ombor: row.warehouseName,
            "O'lchov birligi": row.unit,
            Qoldiq: row.qty,
            "Minimal qoldiq": row.minStock,
            "O'rtacha tannarx": row.avgCost,
            Summa: row.total,
          })),
        },
      ]);
      return xlsxResponse(workbook, `ombor_qoldiqlari_${stamp}.xlsx`);
    }

    if (type === "movement") {
      const rows = await getMovementHistory({
        from,
        to,
        productId: strParam(searchParams.get("productId") ?? undefined),
        warehouseId: strParam(searchParams.get("warehouseId") ?? undefined),
        limit: 5000,
      });
      const workbook = createWorkbook([
        {
          name: "Tovar harakati",
          rows: rows.map((row) => ({
            Sana: formatDate(row.date),
            Tovar: row.productName,
            SKU: row.sku,
            Ombor: row.warehouseName,
            Miqdor: row.qty,
            "Tannarx (1 birlik)": row.cost,
            Hujjat: row.documentNumber ?? "—",
            "Hujjat turi": row.documentType
              ? DOC_TYPES[row.documentType as keyof typeof DOC_TYPES]?.label ??
                row.documentType
              : "—",
            Izoh: row.note ?? "",
          })),
        },
      ]);
      return xlsxResponse(workbook, `tovar_harakati_${stamp}.xlsx`);
    }

    return new Response("Noma'lum hisobot turi", { status: 400 });
  } catch (error) {
    return handleError(error);
  }
}
