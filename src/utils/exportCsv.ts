/**
 * Universal Data Export Utilities (CSV, Excel-compatible Spreadsheet)
 */

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCsv = (val: string | number) => {
    const s = String(val ?? "");
    if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const csvContent = [
    headers.map(escapeCsv).join(","),
    ...rows.map((row) => row.map(escapeCsv).join(",")),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}_${new Date().toISOString().split("T")[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToExcel(
  filename: string,
  sheetTitle: string,
  summaryCards: Array<{ label: string; value: string | number }>,
  headers: string[],
  rows: (string | number)[][]
) {
  // Generate structured Excel-compatible HTML spreadsheet
  const summaryRows = summaryCards
    .map(
      (c) =>
        `<tr><td style="font-weight:bold; background-color:#f1f5f9; border:1px solid #cbd5e1;">${c.label}</td><td style="font-weight:bold; color:#1565c0; border:1px solid #cbd5e1;">${c.value}</td></tr>`
    )
    .join("");

  const headerRow = headers
    .map(
      (h) =>
        `<th style="background-color:#1565c0; color:#ffffff; font-weight:bold; padding:8px 12px; border:1px solid #0d47a1;">${h}</th>`
    )
    .join("");

  const dataRows = rows
    .map(
      (row, idx) =>
        `<tr style="background-color:${idx % 2 === 0 ? "#ffffff" : "#f8fafc"};">${row
          .map((cell) => `<td style="padding:6px 10px; border:1px solid #e2e8f0;">${cell ?? ""}</td>`)
          .join("")}</tr>`
    )
    .join("");

  const excelHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
        <!--[if gte mso 9]>
        <xml>
          <x:ExcelWorkbook>
            <x:ExcelWorksheets>
              <x:ExcelWorksheet>
                <x:Name>${sheetTitle.substring(0, 31)}</x:Name>
                <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
              </x:ExcelWorksheet>
            </x:ExcelWorksheets>
          </x:ExcelWorkbook>
        </xml>
        <![endif]-->
        <style>
          body { font-family: Arial, sans-serif; }
          table { border-collapse: collapse; width: 100%; margin-bottom: 20px; }
          .title { font-size: 18px; font-weight: bold; color: #1565c0; padding: 10px 0; }
          .subtitle { font-size: 12px; color: #64748b; margin-bottom: 12px; }
        </style>
      </head>
      <body>
        <div class="title">${sheetTitle}</div>
        <div class="subtitle">Generated on ${new Date().toLocaleString()} · Dairy Farm Management System</div>
        ${
          summaryCards.length > 0
            ? `<table>
                <thead><tr><th colspan="2" style="background-color:#e2e8f0; text-align:left; padding:6px; font-weight:bold;">Report Summary KPI</th></tr></thead>
                <tbody>${summaryRows}</tbody>
              </table>`
            : ""
        }
        <table>
          <thead>
            <tr>${headerRow}</tr>
          </thead>
          <tbody>
            ${dataRows}
          </tbody>
        </table>
      </body>
    </html>
  `;

  const blob = new Blob(["\uFEFF" + excelHtml], { type: "application/vnd.ms-excel;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}_${new Date().toISOString().split("T")[0]}.xls`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
