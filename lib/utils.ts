import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Tailwind classlarini birlashtirish (shadcn/ui uslubi) */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** 1 234 567 so'm */
export function formatMoney(value: number | null | undefined): string {
  const n = Math.round(Number(value ?? 0));
  return `${formatNumber(n)} so'm`;
}

/** 1 234 567 */
export function formatNumber(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  return Math.round(n)
    .toLocaleString("ru-RU")
    .replace(/\u00A0/g, " ")
    .replace(/,/g, " ");
}

/** 12 500 (qisqa) */
export function formatCompact(value: number): string {
  const n = Math.abs(value);
  if (n >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)} mlrd`;
  if (n >= 1_000_000) return `${(value / 1_000_000).toFixed(1)} mln`;
  if (n >= 1_000) return `${(value / 1_000).toFixed(0)} ming`;
  return formatNumber(value);
}

/** KK.OO.YYYY */
export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}

export function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return `${formatDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** Mahalliy vaqt bo'yicha YYYY-MM-DD (input[type=date] uchun) */
export function toDateInput(value: Date | string = new Date()): string {
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "2026-12-05" yoki "05.12.2026" -> mahalliy vaqt 12:00 (kun siljishini oldini oladi) */
export function parseDateInput(value: string | Date | null | undefined): Date {
  if (value instanceof Date) return value;
  if (!value) return new Date();

  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (iso) {
    return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]), 12, 0, 0, 0);
  }

  const local = /^(\d{1,2})[./](\d{1,2})[./](\d{4})/.exec(value.trim());
  if (local) {
    return new Date(
      Number(local[3]),
      Number(local[2]) - 1,
      Number(local[1]),
      12,
      0,
      0,
      0
    );
  }

  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function endOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
}

export function addDays(d: Date, days: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
}

export type PeriodPreset = "today" | "week" | "month" | "year" | "all" | "custom";

export const PERIOD_LABELS: Record<PeriodPreset, string> = {
  today: "Bugun",
  week: "Hafta",
  month: "Oy",
  year: "Yil",
  all: "Hammasi",
  custom: "Davr",
};

/** URL parametrlaridan davrni hisoblash. Standart: oy boshidan bugungacha. */
export function resolvePeriod(params: {
  from?: string;
  to?: string;
  preset?: string;
}): { from: Date; to: Date; preset: PeriodPreset } {
  const today = new Date();
  const hasCustom = Boolean(params.from || params.to);
  const preset: PeriodPreset =
    (params.preset as PeriodPreset) || (hasCustom ? "custom" : "month");

  let from = startOfMonth(today);
  let to = endOfDay(today);

  switch (preset) {
    case "today":
      from = startOfDay(today);
      break;
    case "week": {
      const day = (today.getDay() + 6) % 7; // dushanba = 0
      from = startOfDay(addDays(today, -day));
      break;
    }
    case "year":
      from = new Date(today.getFullYear(), 0, 1, 0, 0, 0, 0);
      break;
    case "all":
      from = new Date(2020, 0, 1, 0, 0, 0, 0);
      break;
    case "custom": {
      if (params.from) from = startOfDay(parseDateInput(params.from));
      if (params.to) to = endOfDay(parseDateInput(params.to));
      break;
    }
    default:
      break;
  }

  return { from, to, preset };
}

export function strParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function pct(part: number, total: number): number {
  if (!total) return 0;
  return Math.round((part / total) * 1000) / 10;
}

export const MONTH_SHORT = [
  "Yan",
  "Fev",
  "Mar",
  "Apr",
  "May",
  "Iyn",
  "Iyl",
  "Avg",
  "Sen",
  "Okt",
  "Noy",
  "Dek",
];

export function monthLabel(date: Date): string {
  return `${MONTH_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

/** Kunlar soni (inklyuziv) */
export function daysBetween(from: Date, to: Date): number {
  return Math.max(1, Math.round((to.getTime() - from.getTime()) / 86_400_000));
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}
