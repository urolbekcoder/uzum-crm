// Tizim bo'ylab ishlatiladigan konstantalar va o'zbekcha yorliqlar

export const DOC_TYPES = {
  INCOME: {
    label: "Kirim",
    prefix: "KIR",
    description: "Yetkazib beruvchidan tovar qabul qilish",
  },
  TRANSFER: {
    label: "Uzumga jo'natish",
    prefix: "POS",
    description: "Shaxsiy ombordan Uzum omboriga ko'chirish",
  },
  SALE: {
    label: "Sotuv",
    prefix: "SOT",
    description: "Uzum omboridan chiqim",
  },
  RETURN: {
    label: "Qaytarish",
    prefix: "QAY",
    description: "Mijozdan qaytgan tovar",
  },
  WRITE_OFF: {
    label: "Hisobdan chiqarish",
    prefix: "CHQ",
    description: "Brak yoki yo'qolgan tovar",
  },
  INVENTORY: {
    label: "Inventarizatsiya",
    prefix: "INV",
    description: "Haqiqiy qoldiqni kiritish",
  },
} as const;

export type DocType = keyof typeof DOC_TYPES;

export const DOC_TYPE_KEYS = Object.keys(DOC_TYPES) as DocType[];

export const ORDER_STATUS = {
  NEW: "Yangi",
  PACKING: "Yig'ilmoqda",
  DELIVERING: "Yetkazilmoqda",
  COMPLETED: "Sotildi",
  RETURNED: "Vozvrat",
} as const;

export type OrderStatus = keyof typeof ORDER_STATUS;

export const ORDER_STATUS_KEYS = Object.keys(ORDER_STATUS) as OrderStatus[];

export const ORDER_STATUS_STYLES: Record<string, string> = {
  NEW: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  PACKING: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  DELIVERING: "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20",
  COMPLETED: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  RETURNED: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
};

export const WAREHOUSE_TYPES = {
  PERSONAL: "Shaxsiy ombor",
  FBO: "Uzum ombori (FBO)",
  OTHER: "Boshqa ombor",
} as const;

export const WAREHOUSE_TYPE_KEYS = Object.keys(WAREHOUSE_TYPES) as Array<
  keyof typeof WAREHOUSE_TYPES
>;

export const FINANCE_TYPES = {
  PAYOUT: "Uzum to'lovi",
  EXPENSE: "Xarajat",
  CAPITAL_IN: "Kapital kiritish",
  CAPITAL_OUT: "Kapital olish",
} as const;

export type FinanceType = keyof typeof FINANCE_TYPES;

export const EXPENSE_CATEGORIES = {
  ADVERTISING: "Reklama (Uzum Boost)",
  PACKAGING: "Qadoqlash materiallari",
  DELIVERY: "Yetkazib berish",
  RENT: "Ijara",
  TAX: "Soliq",
  SALARY: "Oylik / ish haqi",
  SUPPLIER_PAYMENT: "Ta'minotchiga to'lov",
  OTHER: "Boshqa xarajat",
} as const;

export type ExpenseCategory = keyof typeof EXPENSE_CATEGORIES;

export const ACCOUNTS = {
  CASH: "Kassa",
  BANK: "Hisob raqam",
} as const;

export const USER_ROLES = {
  ADMIN: "Administrator",
  USER: "Operator",
} as const;

export type UserRole = keyof typeof USER_ROLES;

export const USER_ROLE_KEYS = Object.keys(USER_ROLES) as UserRole[];

export const UNITS = ["dona", "kg", "metr", "litr", "qadoq", "komplekt", "juft"];

export const DEFAULT_SETTINGS = {
  shopName: "Uzum Seller CRM",
  uzumApiToken: "",
  uzumApiBase: "https://api-seller.uzum.uz/api/seller-openapi",
};
