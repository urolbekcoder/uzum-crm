import type { Prisma } from "@prisma/client";
import { prisma } from "../db";
import {
  daysBetween,
  formatDate,
  monthKey,
  monthLabel,
  startOfDay,
  toDateInput,
} from "../utils";
import type {
  MonthlyRow,
  MovementRow,
  ReportProductRow,
} from "../types";

interface ChartPoint {
  key: string;
  label: string;
  ts: number;
  revenue: number;
  profit: number;
}

/** Bosh panel uchun barcha ko'rsatkichlar (bitta davr bo'yicha) */
export async function getDashboardData(from: Date, to: Date) {
  const period = { gte: from, lte: to };

  const [sales, returns, transfers, payouts, expenses, capitalIn, capitalOut, products, recentSales] =
    await Promise.all([
      prisma.document.findMany({
        where: { type: "SALE", date: period },
        include: {
          items: { include: { product: { select: { name: true, sku: true } } } },
          warehouseFrom: true,
        },
      }),
      prisma.document.findMany({
        where: { type: "RETURN", date: period },
        include: {
          items: { include: { product: { select: { name: true, sku: true } } } },
        },
      }),
      prisma.document.findMany({
        where: { type: "TRANSFER", date: period },
        include: { items: true },
      }),
      prisma.financeOperation.aggregate({
        where: { type: "PAYOUT", date: period },
        _sum: { amount: true },
      }),
      prisma.financeOperation.aggregate({
        where: {
          type: "EXPENSE",
          date: period,
          OR: [{ category: null }, { category: { not: "SUPPLIER_PAYMENT" } }],
        },
        _sum: { amount: true },
      }),
      prisma.financeOperation.aggregate({
        where: { type: "CAPITAL_IN", date: period },
        _sum: { amount: true },
      }),
      prisma.financeOperation.aggregate({
        where: { type: "CAPITAL_OUT", date: period },
        _sum: { amount: true },
      }),
      prisma.product.findMany({
        include: { stocks: { include: { warehouse: true } } },
      }),
      prisma.document.findMany({
        where: { type: "SALE" },
        orderBy: { date: "desc" },
        take: 6,
        include: {
          items: { include: { product: { select: { name: true } } } },
          warehouseFrom: true,
        },
      }),
    ]);

  // Ombor qoldiqlari (joriy holat)
  let personalQty = 0;
  let personalCost = 0;
  let fboQty = 0;
  let fboCost = 0;

  for (const product of products) {
    for (const stock of product.stocks) {
      const value = stock.qty * stock.avgCost;
      if (stock.warehouse.type === "PERSONAL") {
        personalQty += stock.qty;
        personalCost += value;
      } else if (stock.warehouse.type === "FBO") {
        fboQty += stock.qty;
        fboCost += value;
      }
    }
  }

  // Uzumga jo'natilgan tovarlar (davr bo'yicha)
  const transferredQty = transfers.reduce(
    (sum, doc) => sum + doc.items.reduce((s, i) => s + i.qty, 0),
    0
  );
  const transferredCost = transfers.reduce((sum, doc) => sum + doc.totalCost, 0);

  // Sotuv / vozvrat ko'rsatkichlari
  const revenue =
    sales.reduce((s, d) => s + d.totalAmount, 0) -
    returns.reduce((s, d) => s + d.totalAmount, 0);
  const cogs =
    sales.reduce((s, d) => s + d.totalCost, 0) -
    returns.reduce((s, d) => s + d.totalCost, 0);
  const commission =
    sales.reduce((s, d) => s + d.commission, 0) -
    returns.reduce((s, d) => s + d.commission, 0);
  const logistics = sales.reduce((s, d) => s + d.logistics, 0);
  const otherExpenses = expenses._sum.amount ?? 0;
  const profit = revenue - cogs - commission - logistics - otherExpenses;

  const soldQty = sales.reduce(
    (s, d) => s + d.items.reduce((x, i) => x + i.qty, 0),
    0
  );
  const returnedQty = returns.reduce(
    (s, d) => s + d.items.reduce((x, i) => x + i.qty, 0),
    0
  );

  // Kunlik / oylik grafik
  const useMonths = daysBetween(from, to) > 62;
  const chartMap = new Map<string, ChartPoint>();
  const ensurePoint = (date: Date): ChartPoint => {
    const key = useMonths ? monthKey(date) : toDateInput(date);
    let point = chartMap.get(key);
    if (!point) {
      point = {
        key,
        label: useMonths ? monthLabel(date) : formatDate(date).slice(0, 5),
        ts: useMonths
          ? new Date(date.getFullYear(), date.getMonth(), 1).getTime()
          : startOfDay(date).getTime(),
        revenue: 0,
        profit: 0,
      };
      chartMap.set(key, point);
    }
    return point;
  };

  for (const doc of sales) {
    const point = ensurePoint(doc.date);
    point.revenue += doc.totalAmount;
    point.profit += doc.profit;
  }
  for (const doc of returns) {
    const point = ensurePoint(doc.date);
    point.revenue -= doc.totalAmount;
    point.profit += doc.profit; // vozvrat foydasi manfiy
  }
  const chart = [...chartMap.values()].sort((a, b) => a.ts - b.ts);

  // TOP mahsulotlar (foyda bo'yicha)
  const topMap = new Map<
    string,
    { productId: string; name: string; sku: string; qty: number; revenue: number; profit: number }
  >();

  const accumulate = (
    item: {
      productId: string;
      qty: number;
      amount: number;
      cost: number;
      commission: number;
      logistics: number;
      product: { name: string; sku: string };
    },
    sign: 1 | -1
  ) => {
    let row = topMap.get(item.productId);
    if (!row) {
      row = {
        productId: item.productId,
        name: item.product.name,
        sku: item.product.sku,
        qty: 0,
        revenue: 0,
        profit: 0,
      };
      topMap.set(item.productId, row);
    }
    row.qty += item.qty * sign;
    row.revenue += item.amount * sign;
    row.profit +=
      (item.amount - item.cost * item.qty - item.commission - item.logistics) * sign;
  };

  for (const doc of sales) for (const item of doc.items) accumulate(item, 1);
  for (const doc of returns) for (const item of doc.items) accumulate(item, -1);

  const topProducts = [...topMap.values()]
    .sort((a, b) => b.profit - a.profit)
    .slice(0, 5);

  // Kam qolgan tovarlar
  const lowStock = products
    .map((product) => {
      const qty = product.stocks.reduce((s, x) => s + x.qty, 0);
      return {
        id: product.id,
        name: product.name,
        sku: product.sku,
        unit: product.unit,
        minStock: product.minStock,
        qty,
        breakdown: product.stocks
          .filter((s) => s.qty !== 0)
          .map((s) => ({ warehouse: s.warehouse.name, qty: s.qty })),
      };
    })
    .filter((p) => p.qty <= p.minStock)
    .sort((a, b) => a.qty - b.qty)
    .slice(0, 8);

  return {
    personal: { qty: personalQty, cost: personalCost },
    fbo: { qty: fboQty, cost: fboCost },
    transferred: { qty: transferredQty, cost: transferredCost },
    moneyIn: payouts._sum.amount ?? 0,
    capitalIn: capitalIn._sum.amount ?? 0,
    capitalOut: capitalOut._sum.amount ?? 0,
    capitalNet: (capitalIn._sum.amount ?? 0) - (capitalOut._sum.amount ?? 0),
    soldQty,
    returnedQty,
    ordersCount: sales.length,
    returnsCount: returns.length,
    revenue,
    cogs,
    commission,
    logistics,
    expenses: otherExpenses,
    profit,
    margin: revenue ? Math.round((profit / revenue) * 1000) / 10 : 0,
    chart,
    topProducts,
    lowStock,
    recentSales: recentSales.map((doc) => ({
      id: doc.id,
      number: doc.number,
      date: doc.date,
      status: doc.status ?? "COMPLETED",
      totalAmount: doc.totalAmount,
      profit: doc.profit,
      warehouse: doc.warehouseFrom?.name ?? null,
      productNames: doc.items.map((i) => i.product.name),
    })),
  };
}

/** Tovarlar bo'yicha foyda va marja hisoboti */
export async function getProfitReport(from: Date, to: Date) {
  const period = { gte: from, lte: to };
  const [sales, returns] = await Promise.all([
    prisma.document.findMany({
      where: { type: "SALE", date: period },
      include: { items: { include: { product: true } } },
    }),
    prisma.document.findMany({
      where: { type: "RETURN", date: period },
      include: { items: { include: { product: true } } },
    }),
  ]);

  const map = new Map<string, ReportProductRow>();

  const add = (
    item: {
      productId: string;
      qty: number;
      amount: number;
      cost: number;
      commission: number;
      logistics: number;
      product: { name: string; sku: string };
    },
    sign: 1 | -1
  ) => {
    let row = map.get(item.productId);
    if (!row) {
      row = {
        productId: item.productId,
        name: item.product.name,
        sku: item.product.sku,
        qty: 0,
        revenue: 0,
        cost: 0,
        commission: 0,
        logistics: 0,
        profit: 0,
        margin: 0,
      };
      map.set(item.productId, row);
    }
    row.qty += item.qty * sign;
    row.revenue += item.amount * sign;
    row.cost += item.cost * item.qty * sign;
    row.commission += item.commission * sign;
    row.logistics += item.logistics * sign;
  };

  for (const doc of sales) for (const item of doc.items) add(item, 1);
  for (const doc of returns) for (const item of doc.items) add(item, -1);

  const rows = [...map.values()].map((row) => {
    const profit = row.revenue - row.cost - row.commission - row.logistics;
    return {
      ...row,
      profit,
      margin: row.revenue ? Math.round((profit / row.revenue) * 1000) / 10 : 0,
    };
  });

  rows.sort((a, b) => b.profit - a.profit);
  return rows;
}

/** Oylik sotuv dinamikasi (oxirgi N oy) */
export async function getMonthlyDynamics(months = 12): Promise<MonthlyRow[]> {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);
  const period = { gte: start };

  const [sales, returns, expenses] = await Promise.all([
    prisma.document.findMany({ where: { type: "SALE", date: period } }),
    prisma.document.findMany({ where: { type: "RETURN", date: period } }),
    prisma.financeOperation.findMany({
      where: {
        type: "EXPENSE",
        date: period,
        OR: [{ category: null }, { category: { not: "SUPPLIER_PAYMENT" } }],
      },
    }),
  ]);

  const map = new Map<string, MonthlyRow>();
  for (let i = 0; i < months; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1) + i, 1);
    map.set(monthKey(d), {
      key: monthKey(d),
      label: monthLabel(d),
      revenue: 0,
      cost: 0,
      commission: 0,
      logistics: 0,
      expenses: 0,
      profit: 0,
      orders: 0,
    });
  }

  for (const doc of sales) {
    const row = map.get(monthKey(doc.date));
    if (!row) continue;
    row.revenue += doc.totalAmount;
    row.cost += doc.totalCost;
    row.commission += doc.commission;
    row.logistics += doc.logistics;
    row.orders += 1;
  }
  for (const doc of returns) {
    const row = map.get(monthKey(doc.date));
    if (!row) continue;
    row.revenue -= doc.totalAmount;
    row.cost -= doc.totalCost;
    row.commission -= doc.commission;
  }
  for (const op of expenses) {
    const row = map.get(monthKey(op.date));
    if (!row) continue;
    row.expenses += op.amount;
  }

  const rows = [...map.values()];
  for (const row of rows) {
    row.profit =
      row.revenue - row.cost - row.commission - row.logistics - row.expenses;
  }
  return rows;
}

/** Ombor qoldiqlari hisoboti */
export async function getStockReport() {
  const stocks = await prisma.stock.findMany({
    include: { product: true, warehouse: true },
    orderBy: [{ warehouse: { name: "asc" } }, { product: { name: "asc" } }],
  });

  return stocks.map((s) => ({
    id: s.id,
    productId: s.productId,
    productName: s.product.name,
    sku: s.product.sku,
    unit: s.product.unit,
    warehouseName: s.warehouse.name,
    warehouseType: s.warehouse.type,
    qty: s.qty,
    avgCost: s.avgCost,
    total: s.qty * s.avgCost,
    minStock: s.product.minStock,
  }));
}

/** Tovar harakati tarixi */
export async function getMovementHistory(filters: {
  from?: Date;
  to?: Date;
  productId?: string;
  warehouseId?: string;
  limit?: number;
}): Promise<MovementRow[]> {
  const where: Prisma.StockMovementWhereInput = {};
  if (filters.from || filters.to) {
    where.date = {};
    if (filters.from) where.date.gte = filters.from;
    if (filters.to) where.date.lte = filters.to;
  }
  if (filters.productId) where.productId = filters.productId;
  if (filters.warehouseId) where.warehouseId = filters.warehouseId;

  const movements = await prisma.stockMovement.findMany({
    where,
    include: {
      product: { select: { name: true, sku: true } },
      warehouse: { select: { name: true } },
      document: { select: { number: true, type: true } },
    },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    take: filters.limit ?? 300,
  });

  return movements.map((m) => ({
    id: m.id,
    date: m.date.toISOString(),
    productName: m.product.name,
    sku: m.product.sku,
    warehouseName: m.warehouse.name,
    qty: m.qty,
    cost: m.cost,
    documentNumber: m.document?.number ?? null,
    documentType: m.document?.type ?? null,
    note: m.note,
  }));
}
