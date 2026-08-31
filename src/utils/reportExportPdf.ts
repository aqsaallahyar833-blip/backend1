import { jsPDF } from "jspdf";

export interface ReportPdfOptions {
  reportTitle: string;
  farmName?: string;
  dateRangeLabel: string;
  summaryCards: Array<{ label: string; value: string | number }>;
  headers: string[];
  rows: (string | number)[][];
  filename?: string;
}

export function generateReportPdf(options: ReportPdfOptions): void {
  const doc = new jsPDF({
    orientation: options.headers.length > 6 ? "landscape" : "portrait",
    unit: "mm",
    format: "a4",
  });

  const isLandscape = options.headers.length > 6;
  const pageWidth = isLandscape ? 297 : 210;
  const pageHeight = isLandscape ? 210 : 297;
  const marginX = 12;
  const contentWidth = pageWidth - marginX * 2;
  let currentPage = 1;

  const farmName = options.farmName || "Punjab Commercial Dairy Farm";

  // Draw Header
  const drawPageHeader = (pageNumber: number) => {
    doc.setFillColor(21, 101, 192); // Deep blue header
    doc.rect(0, 0, pageWidth, 22, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(farmName.toUpperCase(), marginX, 9);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(`REPORT: ${options.reportTitle.toUpperCase()}  |  PERIOD: ${options.dateRangeLabel}`, marginX, 15);
    doc.text(
      `Generated: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`,
      pageWidth - marginX - 45,
      15
    );
  };

  // Draw Footer
  const drawPageFooter = (pageNumber: number) => {
    const footerY = pageHeight - 10;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(marginX, footerY - 2, pageWidth - marginX, footerY - 2);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text("Official Audit Report · Dairy Farm Management System", marginX, footerY + 2);
    doc.text(`Page ${pageNumber}`, pageWidth - marginX - 12, footerY + 2);
  };

  drawPageHeader(1);

  let y = 28;

  // Draw KPI Summary Cards on Page 1
  if (options.summaryCards && options.summaryCards.length > 0) {
    const cardCount = Math.min(options.summaryCards.length, 6);
    const cardGap = 4;
    const cardWidth = (contentWidth - cardGap * (cardCount - 1)) / cardCount;
    const cardHeight = 16;

    options.summaryCards.slice(0, cardCount).forEach((card, idx) => {
      const cardX = marginX + idx * (cardWidth + cardGap);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(cardX, y, cardWidth, cardHeight, 1.5, 1.5, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text(card.label.toUpperCase(), cardX + 3, y + 5);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(String(card.value), cardX + 3, y + 12);
    });

    y += cardHeight + 6;
  }

  // Draw Table
  const colCount = options.headers.length;
  const colWidth = contentWidth / colCount;
  const rowHeight = 6.5;

  // Header Row
  doc.setFillColor(238, 242, 255);
  doc.setDrawColor(199, 210, 254);
  doc.rect(marginX, y, contentWidth, rowHeight + 1, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(30, 58, 138);

  options.headers.forEach((header, i) => {
    const cellX = marginX + i * colWidth + 2;
    doc.text(header, cellX, y + 5);
  });

  y += rowHeight + 1;

  // Data Rows
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);

  options.rows.forEach((row, rowIdx) => {
    if (y + rowHeight > pageHeight - 16) {
      drawPageFooter(currentPage);
      doc.addPage();
      currentPage++;
      drawPageHeader(currentPage);
      y = 28;

      // Repeat Table Header
      doc.setFillColor(238, 242, 255);
      doc.setDrawColor(199, 210, 254);
      doc.rect(marginX, y, contentWidth, rowHeight + 1, "FD");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(30, 58, 138);
      options.headers.forEach((header, i) => {
        const cellX = marginX + i * colWidth + 2;
        doc.text(header, cellX, y + 5);
      });
      y += rowHeight + 1;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
    }

    if (rowIdx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(marginX, y, contentWidth, rowHeight, "F");
    }

    doc.setDrawColor(241, 245, 249);
    doc.line(marginX, y + rowHeight, marginX + contentWidth, y + rowHeight);

    doc.setTextColor(30, 41, 59);
    row.forEach((val, i) => {
      const cellX = marginX + i * colWidth + 2;
      const str = String(val ?? "");
      const truncated = str.length > 28 ? str.substring(0, 26) + "…" : str;
      doc.text(truncated, cellX, y + 4.5);
    });

    y += rowHeight;
  });

  drawPageFooter(currentPage);

  const safeFilename = (options.filename || options.reportTitle.toLowerCase().replace(/\s+/g, "_")) + `_${new Date().toISOString().split("T")[0]}.pdf`;
  doc.save(safeFilename);
}
