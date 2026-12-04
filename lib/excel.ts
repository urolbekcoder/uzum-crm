import * as XLSX from "xlsx";

export interface SheetDefinition {
  name: string;
  rows: Array<Record<string, unknown>>;
}

/** Bir nechta varaqdan iborat Excel kitobini yaratish */
export function createWorkbook(sheets: SheetDefinition[]): XLSX.WorkBook {
  const workbook = XLSX.utils.book_new();

  for (const sheet of sheets) {
    const rows = sheet.rows.length
      ? sheet.rows
      : [{ "Ma'lumot": "Ma'lumot topilmadi" }];
    const worksheet = XLSX.utils.json_to_sheet(rows);

    const keys = Object.keys(rows[0] ?? {});
    worksheet["!cols"] = keys.map((key) => ({
      wch: Math.min(45, Math.max(14, key.length + 6)),
    }));

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      sheet.name.slice(0, 31) || "Sheet"
    );
  }

  return workbook;
}

/** Excel faylni HTTP javob sifatida qaytarish */
export function xlsxResponse(
  workbook: XLSX.WorkBook,
  filename: string
): Response {
  const buffer = XLSX.write(workbook, {
    type: "buffer",
    bookType: "xlsx",
  }) as Buffer;

  const safeName = filename.replace(/[^\w.\-]+/g, "_");

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(
        filename
      )}`,
      "Cache-Control": "no-store",
    },
  });
}
