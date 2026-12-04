import { prisma } from "../db";
import { parseDateInput } from "../utils";
import { ValidationError } from "./documents";

export interface FinanceInput {
  type: string;
  category?: string | null;
  amount: number;
  account?: string;
  date?: string | Date;
  note?: string | null;
  counterpartyId?: string | null;
}

const FINANCE_TYPES = ["PAYOUT", "EXPENSE", "CAPITAL_IN", "CAPITAL_OUT"];

/** Moliyaviy operatsiya (to'lov, xarajat, kapital) qo'shish */
export async function createFinanceOperation(input: FinanceInput) {
  if (!FINANCE_TYPES.includes(input.type)) {
    throw new ValidationError("Operatsiya turi noto'g'ri");
  }
  const amount = Math.round(Number(input.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new ValidationError("Summa 0 dan katta bo'lishi kerak");
  }
  if (
    input.type === "EXPENSE" &&
    input.category === "SUPPLIER_PAYMENT" &&
    !input.counterpartyId
  ) {
    throw new ValidationError("Ta'minotchini tanlang");
  }

  return prisma.financeOperation.create({
    data: {
      type: input.type,
      category: input.category || null,
      amount,
      account: input.account === "CASH" ? "CASH" : "BANK",
      date: parseDateInput(input.date ?? new Date()),
      note: input.note || null,
      counterpartyId: input.counterpartyId || null,
    },
  });
}

export async function deleteFinanceOperation(id: string) {
  await prisma.financeOperation.delete({ where: { id } });
  return { ok: true };
}

/** Umumiy moliyaviy holat: balans = kapital + tushum - xarajat */
export async function getFinanceSummary() {
  const grouped = await prisma.financeOperation.groupBy({
    by: ["type"],
    _sum: { amount: true },
  });

  const totals: Record<string, number> = {};
  for (const row of grouped) totals[row.type] = row._sum.amount ?? 0;

  const payouts = totals.PAYOUT ?? 0;
  const expenses = totals.EXPENSE ?? 0;
  const capitalIn = totals.CAPITAL_IN ?? 0;
  const capitalOut = totals.CAPITAL_OUT ?? 0;

  return {
    payouts,
    expenses,
    capitalIn,
    capitalOut,
    capitalNet: capitalIn - capitalOut,
    balance: capitalIn - capitalOut + payouts - expenses,
  };
}
