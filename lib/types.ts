// UI komponentlar o'rtasida ishlatiladigan ko'rinish (view) tiplari

export interface WarehouseOption {
  id: string;
  name: string;
  type: string;
}

export interface StockView {
  warehouseId: string;
  warehouseName: string;
  warehouseType: string;
  qty: number;
  avgCost: number;
}

export interface ProductOption {
  id: string;
  name: string;
  sku: string;
  unit: string;
  salePrice: number;
  commissionPercent: number;
  logisticsCost: number;
  minStock: number;
  isActive: boolean;
  categoryName: string | null;
  imageUrl: string | null;
  barcode: string | null;
  stocks: StockView[];
  totalQty: number;
  totalCost: number;
}

export interface DocumentItemView {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  unit: string;
  qty: number;
  actualQty: number | null;
  price: number;
  cost: number;
  amount: number;
  commission: number;
  logistics: number;
}

export interface DocumentView {
  id: string;
  type: string;
  number: string;
  date: string;
  comment: string | null;
  status: string | null;
  channel: string | null;
  source: string;
  warehouseFrom: string | null;
  warehouseTo: string | null;
  counterparty: string | null;
  totalAmount: number;
  totalCost: number;
  commission: number;
  logistics: number;
  profit: number;
  items: DocumentItemView[];
}

export interface SaleView {
  id: string;
  number: string;
  date: string;
  status: string;
  channel: string | null;
  comment: string | null;
  totalAmount: number;
  totalCost: number;
  commission: number;
  logistics: number;
  profit: number;
  qty: number;
  itemsLabel: string;
  productNames: string[];
  warehouse: string | null;
}

export interface FinanceRow {
  id: string;
  type: string;
  category: string | null;
  amount: number;
  account: string;
  date: string;
  note: string | null;
  counterparty: string | null;
}

export interface CounterpartyRow {
  id: string;
  name: string;
  phone: string | null;
  note: string | null;
  isSupplier: boolean;
  purchases: number;
  paid: number;
  debt: number;
  purchasesCount: number;
}

export interface ReportProductRow {
  productId: string;
  name: string;
  sku: string;
  qty: number;
  revenue: number;
  cost: number;
  commission: number;
  logistics: number;
  profit: number;
  margin: number;
}

export interface MonthlyRow {
  key: string;
  label: string;
  revenue: number;
  cost: number;
  commission: number;
  logistics: number;
  expenses: number;
  profit: number;
  orders: number;
}

export interface MovementRow {
  id: string;
  date: string;
  productName: string;
  sku: string;
  warehouseName: string;
  qty: number;
  cost: number;
  documentNumber: string | null;
  documentType: string | null;
  note: string | null;
}

export interface SessionUserView {
  id: string;
  username: string;
  name: string;
  role: string;
}

export interface AdminUserView {
  id: string;
  username: string;
  name: string;
  role: string;
  isActive: boolean;
  lastLoginAt: string | Date | null;
  createdAt: string | Date;
}
