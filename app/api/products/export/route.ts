import { prisma } from "@/lib/db";
import { guard, handleError } from "@/lib/api";
import { createWorkbook, xlsxResponse } from "@/lib/excel";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await guard();
  if (denied) return denied;

  try {
    const products = await prisma.product.findMany({
      include: { category: true, stocks: true },
      orderBy: { name: "asc" },
    });

    const rows = products.map((product) => ({
      Nomi: product.name,
      SKU: product.sku,
      "Shtrix-kod": product.barcode ?? "",
      Kategoriya: product.category?.name ?? "",
      "O'lchov birligi": product.unit,
      "Sotuv narxi": product.salePrice,
      "Minimal qoldiq": product.minStock,
      "Komissiya %": product.commissionPercent,
      Logistika: product.logisticsCost,
      Qoldiq: product.stocks.reduce((sum, s) => sum + s.qty, 0),
      "O'rtacha tannarx":
        product.stocks.find((s) => s.qty > 0)?.avgCost ?? 0,
      Holat: product.isActive ? "Faol" : "Arxiv",
      "Qo'shilgan sana": formatDate(product.createdAt),
    }));

    const workbook = createWorkbook([{ name: "Tovarlar", rows }]);
    return xlsxResponse(
      workbook,
      `tovarlar_${formatDate(new Date()).replace(/\./g, "-")}.xlsx`
    );
  } catch (error) {
    return handleError(error);
  }
}
