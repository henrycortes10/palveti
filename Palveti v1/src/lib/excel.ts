import * as XLSX from "xlsx";

export interface ExcelSheetDefinition {
  name: string;
  rows: Record<string, string | number | boolean | null | undefined>[];
}

export function buildExcelBuffer(sheets: ExcelSheetDefinition[]): Buffer {
  const workbook = XLSX.utils.book_new();

  for (const sheet of sheets) {
    const safeName = sheet.name.slice(0, 31);
    const worksheet = XLSX.utils.json_to_sheet(sheet.rows);

    const headers = sheet.rows[0] ? Object.keys(sheet.rows[0]) : [];
    if (headers.length > 0) {
      worksheet["!cols"] = headers.map((header) => {
        const maxLen = Math.max(
          header.length,
          ...sheet.rows.map((r) => String(r[header] ?? "").length)
        );
        return { wch: Math.min(Math.max(maxLen + 3, 12), 45) };
      });
    }

    XLSX.utils.book_append_sheet(workbook, worksheet, safeName);
  }

  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
}
