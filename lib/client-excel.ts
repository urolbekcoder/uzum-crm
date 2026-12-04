import * as XLSX from "xlsx";
import { toDateInput } from "./utils";

export interface ParsedSheet {
  headers: string[];
  rows: Array<Record<string, unknown>>;
  sheetName: string;
}

/** Excel/CSV faylni brauzerda o'qish */
export async function parseSheetFile(file: File): Promise<ParsedSheet> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new Error("Faylda varaq topilmadi");

  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
    raw: true,
  });

  const headers = rows.length ? Object.keys(rows[0]) : [];
  return { headers, rows, sheetName };
}

/** Sarlavhalarni solishtirish uchun normallashtirish */
export function normalizeHeader(value: string): string {
  return value
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9а-яё]+/gi, " ")
    .trim();
}

/** Ustun nomidan maydonni avtomatik aniqlash */
export function guessColumn(
  headers: string[],
  candidates: string[]
): string | undefined {
  for (const header of headers) {
    const normalized = normalizeHeader(header);
    if (candidates.some((candidate) => normalized.includes(candidate))) {
      return header;
    }
  }
  return undefined;
}

/** Excel sana (serial yoki matn) -> YYYY-MM-DD */
export function normalizeDate(value: unknown): string {
  if (value === null || value === undefined || value === "") return "";

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return toDateInput(value);
  }

  if (typeof value === "number") {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) {
      return `${parsed.y}-${String(parsed.m).padStart(2, "0")}-${String(
        parsed.d
      ).padStart(2, "0")}`;
    }
  }

  const text = String(value).trim();
  const local = /^(\d{1,2})[./](\d{1,2})[./](\d{4})/.exec(text);
  if (local) {
    return `${local[3]}-${local[2].padStart(2, "0")}-${local[1].padStart(2, "0")}`;
  }

  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;

  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? "" : toDateInput(date);
}

/** "1 234,50 so'm" -> 1234.5 */
export function normalizeNumber(value: unknown): number {
  if (value === null || value === undefined || value === "") return 0;
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;

  const cleaned = String(value)
    .replace(/\s/g, "")
    .replace(/so['’]?m/gi, "")
    .replace(/[^\d.,-]/g, "")
    .replace(/,/g, ".");

  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

/** Eksport uchun fayl nomi */
export function exportFileName(prefix: string): string {
  return `${prefix}_${toDateInput(new Date()).replace(/-/g, "")}.xlsx`;
}
