import { prisma } from "./db";
import type {
  ProductOption,
  WarehouseOption,
} from "./types";

/** Tovar + barcha omborlardagi qoldiqlar (UI uchun) */
export async function getProductOptions(
  includeInactive = false
): Promise<ProductOption[]> {
  const products = await prisma.product.findMany({
    where: includeInactive ? undefined : { isActive: true },
    include: { category: true, stocks: { include: { warehouse: true } } },
    orderBy: { name: "asc" },
  });

  return products.map((product) => ({
    id: product.id,
    name: product.name,
    sku: product.sku,
    unit: product.unit,
    salePrice: product.salePrice,
    commissionPercent: product.commissionPercent,
    logisticsCost: product.logisticsCost,
    minStock: product.minStock,
    isActive: product.isActive,
    categoryName: product.category?.name ?? null,
    imageUrl: product.imageUrl,
    barcode: product.barcode,
    stocks: product.stocks.map((stock) => ({
      warehouseId: stock.warehouseId,
      warehouseName: stock.warehouse.name,
      warehouseType: stock.warehouse.type,
      qty: stock.qty,
      avgCost: stock.avgCost,
    })),
    totalQty: product.stocks.reduce((sum, stock) => sum + stock.qty, 0),
    totalCost: product.stocks.reduce(
      (sum, stock) => sum + stock.qty * stock.avgCost,
      0
    ),
  }));
}

export async function getWarehouseOptions(): Promise<WarehouseOption[]> {
  const warehouses = await prisma.warehouse.findMany({
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
  });
  return warehouses.map((warehouse) => ({
    id: warehouse.id,
    name: warehouse.name,
    type: warehouse.type,
  }));
}

export async function getCategoryNames(): Promise<string[]> {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
  });
  return categories.map((category) => category.name);
}

/** Sotuv hujjatlarini tanlash (vozvrat uchun) */
export async function getRecentSalesForReturn() {
  const sales = await prisma.document.findMany({
    where: { type: "SALE" },
    include: { items: { include: { product: true } } },
    orderBy: { date: "desc" },
    take: 60,
  });

  return sales.map((sale) => ({
    id: sale.id,
    number: sale.number,
    date: sale.date.toISOString(),
    totalAmount: sale.totalAmount,
    items: sale.items.map((item) => ({
      productId: item.productId,
      name: item.product.name,
      qty: item.qty,
      price: item.price,
      cost: item.cost,
      commission: item.commission,
    })),
  }));
}
