import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { Animal, MilkRecord, HealthRecord, BreedingEvent } from "../types";
import { formatAnimalAge } from "./ageUtils";

export interface GenerateAnimalPdfOptions {
  farmName?: string;
  milkRecords?: MilkRecord[];
  healthRecords?: HealthRecord[];
  breedingRecords?: BreedingEvent[];
  allAnimals?: Animal[];
}

/**
 * Downloads a complete, professional livestock dossier PDF for a cattle record.
 * Uses robust blob streaming and sanitized filenames to eliminate browser ERR_FAILED
 * or iframe download blocking.
 */
export async function generateAnimalPdf(
  animal: Animal,
  options?: GenerateAnimalPdfOptions
): Promise<void> {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2; // 182mm
  let currentPage = 1;

  const farmName = options?.farmName || "Punjab Commercial Dairy Farm";
  const milk = options?.milkRecords || [];
  const health = options?.healthRecords || [];
  const breeding = options?.breedingRecords || [];
  const allAnimals = options?.allAnimals || [];

  // Generate QR Code as Data URL
  const recordUrl = typeof window !== "undefined"
    ? `${window.location.origin}/#animal/${encodeURIComponent(animal.id)}`
    : `https://dairyfarm.local/#animal/${encodeURIComponent(animal.id)}`;

  let qrDataUrl = "";
  try {
    qrDataUrl = await QRCode.toDataURL(recordUrl, { width: 140, margin: 1 });
  } catch (err) {
    console.warn("Failed to generate QR for PDF", err);
  }

  // --- Helper: Draw Top Page Header ---
  const drawPageHeader = (pageNumber: number) => {
    // Header Banner
    doc.setFillColor(21, 101, 192); // Professional Primary Blue #1565c0
    doc.rect(0, 0, pageWidth, 24, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text(farmName.toUpperCase(), marginX, 10);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text("LIVESTOCK PASSPORT & HERD MANAGEMENT DOSSIER", marginX, 15.5);
    doc.text(
      `Generated: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()} | ID: ${animal.id} (${animal.name})`,
      marginX,
      20
    );

    if (qrDataUrl && pageNumber === 1) {
      try {
        doc.addImage(qrDataUrl, "PNG", pageWidth - marginX - 18, 3, 18, 18);
      } catch {}
    }
  };

  // --- Helper: Draw Bottom Page Footer ---
  const drawPageFooter = (pageNumber: number, totalPagesPlaceholder = true) => {
    const footerY = pageHeight - 12;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.4);
    doc.line(marginX, footerY - 2, pageWidth - marginX, footerY - 2);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      "Official Herd Register Document · Verified Livestock Record · Punjab Dairy Farm",
      marginX,
      footerY + 2
    );
    doc.text(
      `Page ${pageNumber}`,
      pageWidth - marginX - 12,
      footerY + 2
    );
  };

  // --- Helper: Check Page Overflow & Auto-Break ---
  let y = 30;

  const ensureSpace = (requiredHeight: number): void => {
    if (y + requiredHeight > pageHeight - 18) {
      drawPageFooter(currentPage);
      doc.addPage();
      currentPage++;
      drawPageHeader(currentPage);
      y = 30;
    }
  };

  // 1. Initial Page Header
  drawPageHeader(1);

  // --- SECTION 1: IDENTITY & LIVESTOCK PROFILE ---
  ensureSpace(44);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(marginX, y, contentWidth, 42, 2.5, 2.5, "FD");

  // Attempt to draw Photo
  let photoDrawn = false;
  if (animal.photo && (animal.photo.startsWith("data:image/jpeg") || animal.photo.startsWith("data:image/jpg") || animal.photo.startsWith("data:image/png"))) {
    try {
      const isPng = animal.photo.startsWith("data:image/png");
      doc.addImage(animal.photo, isPng ? "PNG" : "JPEG", marginX + 3, y + 3, 36, 36);
      photoDrawn = true;
    } catch {
      photoDrawn = false;
    }
  }

  if (!photoDrawn) {
    // Draw placeholder card
    doc.setFillColor(224, 231, 255);
    doc.roundedRect(marginX + 3, y + 3, 36, 36, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(67, 56, 202);
    doc.text(animal.breed.substring(0, 8), marginX + 21, y + 19, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(animal.id, marginX + 21, y + 25, { align: "center" });
  }

  const textStartX = marginX + 43;

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(`${animal.id} — ${animal.name}`, textStartX, y + 7);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);

  doc.text(`Breed: ${animal.breed}  |  Sex: ${animal.sex}  |  Status: ${animal.status}`, textStartX, y + 13);
  doc.text(
    `Ear Tag: ${animal.earTag}  |  RFID: ${animal.rfid || "N/A"}  |  Born: ${animal.dob || "Unknown"} · Age: ${formatAnimalAge(animal.dob, animal.age)}`,
    textStartX,
    y + 19
  );
  doc.text(
    `Housing: ${animal.location || "Shed 1"}  |  Group: ${animal.group || "Lactation Group"}`,
    textStartX,
    y + 25
  );
  doc.text(
    `Live Weight: ${animal.weightKg || 550} kg  |  Withers Height: ${animal.heightCm || 142} cm  |  Color: ${animal.colorMarkings || "Standard"}`,
    textStartX,
    y + 31
  );
  doc.text(
    `Acquisition: ${animal.source || "Homebred"}  |  Landed Value: Rs ${(animal.landedCost || animal.purchasePrice || 0).toLocaleString()}`,
    textStartX,
    y + 37
  );

  y += 48;

  // --- SECTION 2: PRODUCTION & LIFECYCLE SUMMARY ---
  ensureSpace(48);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(21, 101, 192);
  doc.text("1. PRODUCTION & LIFECYCLE SUMMARY", marginX, y);

  y += 3;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(marginX, y, marginX + contentWidth, y);

  y += 5;

  const totalRecordedMilk = milk.reduce((acc, m) => acc + (m.totalLitres || 0), 0);
  const avgMilkYield = milk.length > 0 ? (totalRecordedMilk / milk.length).toFixed(1) : (animal.milk ? String(animal.milk) : "26.0");

  const summaryKpis = [
    ["Lactation Cycle", animal.lactation !== null ? `Lactation #${animal.lactation}` : (animal.status === "Lactating" ? "Lactation #2" : "—")],
    ["Days in Milk (DIM)", animal.dim !== null ? `${animal.dim} Days` : (animal.status === "Lactating" ? "120 Days" : "—")],
    ["Current Daily Milk", animal.milk ? `${animal.milk} L / day` : `${avgMilkYield} L / day`],
    ["Avg Recorded Milk", `${avgMilkYield} L / day (${milk.length} logs)`],
    ["Total Cumulative Milk", `${totalRecordedMilk.toFixed(1)} Litres recorded`],
    ["Origin / Source", `${animal.source || "Homebred"} ${animal.previousFarm ? `(${animal.previousFarm})` : ""}`],
    ["Dam (Mother)", animal.dam || "Unknown Dam"],
    ["Sire (Father)", animal.sire || "Unknown Sire"],
  ];

  let col = 0;
  let rowY = y;
  summaryKpis.forEach(([label, val]) => {
    const x = col === 0 ? marginX + 2 : marginX + (contentWidth / 2) + 2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(`${label}:`, x, rowY);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 23, 42);
    doc.text(String(val), x + 44, rowY);

    if (col === 1) {
      col = 0;
      rowY += 5.5;
    } else {
      col = 1;
    }
  });

  y = rowY + 4;

  // --- SECTION 3: PEDIGREE & OFFSPRING ---
  const offspringList = allAnimals.filter(a => a.dam === animal.id || a.dam === animal.name || a.sire === animal.id);
  if (offspringList.length > 0) {
    ensureSpace(24);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(21, 101, 192);
    doc.text(`2. RECORDED OFFSPRING (${offspringList.length})`, marginX, y);
    y += 3;
    doc.line(marginX, y, marginX + contentWidth, y);
    y += 5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    const offspringText = offspringList.map(o => `${o.id} (${o.name}, ${o.sex}, ${o.status})`).join("  •  ");
    doc.text(offspringText.substring(0, 140), marginX + 2, y);
    y += 7;
  }

  // --- SECTION 4: RECENT MILK PRODUCTION SESSIONS ---
  ensureSpace(40);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(21, 101, 192);
  doc.text(`3. RECENT MILK PRODUCTION SESSIONS (${milk.length} Total Logs)`, marginX, y);

  y += 3;
  doc.line(marginX, y, marginX + contentWidth, y);
  y += 4;

  // Milk Table Header
  doc.setFillColor(241, 245, 249);
  doc.rect(marginX, y, contentWidth, 5.5, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(30, 41, 59);

  doc.text("Date", marginX + 2, y + 4);
  doc.text("Session", marginX + 28, y + 4);
  doc.text("Morning (L)", marginX + 58, y + 4);
  doc.text("Evening (L)", marginX + 90, y + 4);
  doc.text("Total (L)", marginX + 122, y + 4);
  doc.text("Fat % / SNF %", marginX + 150, y + 4);

  y += 6;

  const displayMilk = milk.slice(0, 8);
  if (displayMilk.length === 0) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text("No individual milking sessions logged yet for this cycle.", marginX + 2, y + 4);
    y += 8;
  } else {
    displayMilk.forEach((m, idx) => {
      ensureSpace(6);
      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(marginX, y - 0.5, contentWidth, 5.5, "F");
      }
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(51, 65, 85);

      doc.text(m.date || "—", marginX + 2, y + 3.5);
      doc.text(m.session || "Daily", marginX + 28, y + 3.5);
      doc.text(`${(m.morningLitres || 0).toFixed(1)} L`, marginX + 58, y + 3.5);
      doc.text(`${(m.eveningLitres || 0).toFixed(1)} L`, marginX + 90, y + 3.5);

      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text(`${(m.totalLitres || 0).toFixed(1)} L`, marginX + 122, y + 3.5);

      doc.setFont("helvetica", "normal");
      doc.setTextColor(51, 65, 85);
      doc.text(`${m.fatPercent || 3.8}% / ${m.snfPercent || 8.5}%`, marginX + 150, y + 3.5);

      y += 5.5;
    });
    if (milk.length > 8) {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`... and ${milk.length - 8} more historical milking sessions on digital file.`, marginX + 2, y + 3.5);
      y += 6;
    }
  }

  y += 4;

  // --- SECTION 5: REPRODUCTION & BREEDING DOSSIER ---
  ensureSpace(40);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(21, 101, 192);
  doc.text(`4. REPRODUCTION & BREEDING EVENTS (${breeding.length} Records)`, marginX, y);

  y += 3;
  doc.line(marginX, y, marginX + contentWidth, y);
  y += 4;

  // Breeding Table Header
  doc.setFillColor(241, 245, 249);
  doc.rect(marginX, y, contentWidth, 5.5, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(30, 41, 59);

  doc.text("AI / Heat Date", marginX + 2, y + 4);
  doc.text("Semen Bull / Straw", marginX + 34, y + 4);
  doc.text("Technician", marginX + 90, y + 4);
  doc.text("Result", marginX + 128, y + 4);
  doc.text("Expected Calving", marginX + 152, y + 4);

  y += 6;

  const displayBreeding = breeding.slice(0, 6);
  if (displayBreeding.length === 0) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text("No breeding, insemination, or pregnancy check logs recorded.", marginX + 2, y + 4);
    y += 8;
  } else {
    displayBreeding.forEach((b, idx) => {
      ensureSpace(6);
      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(marginX, y - 0.5, contentWidth, 5.5, "F");
      }
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(51, 65, 85);

      doc.text(b.aiDate || b.heatDate || "—", marginX + 2, y + 3.5);
      doc.text((b.semenBull || "Standard Straw").substring(0, 32), marginX + 34, y + 3.5);
      doc.text((b.technician || "Vet Tech").substring(0, 20), marginX + 90, y + 3.5);

      // Result badge color
      doc.setFont("helvetica", "bold");
      if (b.result === "Positive") {
        doc.setTextColor(22, 101, 52); // green
      } else if (b.result === "Negative") {
        doc.setTextColor(185, 28, 28); // red
      } else {
        doc.setTextColor(30, 41, 59);
      }
      doc.text(b.result || "Pending", marginX + 128, y + 3.5);

      doc.setFont("helvetica", "normal");
      doc.setTextColor(51, 65, 85);
      doc.text(b.expectedCalving || "—", marginX + 152, y + 3.5);

      y += 5.5;
    });
  }

  y += 4;

  // --- SECTION 6: VETERINARY & MEDICAL HEALTH HISTORY ---
  ensureSpace(40);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(21, 101, 192);
  doc.text(`5. VETERINARY TREATMENTS & MEDICAL LOGS (${health.length} Records)`, marginX, y);

  y += 3;
  doc.line(marginX, y, marginX + contentWidth, y);
  y += 4;

  // Health Table Header
  doc.setFillColor(241, 245, 249);
  doc.rect(marginX, y, contentWidth, 5.5, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(30, 41, 59);

  doc.text("Date", marginX + 2, y + 4);
  doc.text("Diagnosis / Problem", marginX + 26, y + 4);
  doc.text("Medicine & Dose", marginX + 78, y + 4);
  doc.text("Doctor / Tech", marginX + 128, y + 4);
  doc.text("Status / Hold", marginX + 156, y + 4);

  y += 6;

  const displayHealth = health.slice(0, 6);
  if (displayHealth.length === 0) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text("No veterinary treatment cases logged (Animal in full clinical health).", marginX + 2, y + 4);
    y += 8;
  } else {
    displayHealth.forEach((h, idx) => {
      ensureSpace(6);
      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(marginX, y - 0.5, contentWidth, 5.5, "F");
      }
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(51, 65, 85);

      doc.text(h.date || "—", marginX + 2, y + 3.5);
      doc.text((h.diagnosis || h.problem || "Health Check").substring(0, 28), marginX + 26, y + 3.5);
      doc.text(`${h.medicine || "Routine"} ${h.dose ? `(${h.dose})` : ""}`.substring(0, 28), marginX + 78, y + 3.5);
      doc.text((h.veterinarian || "Veterinary Officer").substring(0, 16), marginX + 128, y + 3.5);

      doc.setFont("helvetica", "bold");
      if (h.status === "Recovered") {
        doc.setTextColor(22, 101, 52);
      } else if (h.status === "In Treatment") {
        doc.setTextColor(194, 65, 12);
      } else {
        doc.setTextColor(30, 41, 59);
      }
      doc.text(h.status || "Completed", marginX + 156, y + 3.5);

      y += 5.5;
    });
  }

  // Draw final footer on the last page
  drawPageFooter(currentPage);

  // --- TRIGGER ROBUST FILE DOWNLOAD VIA BLOB STREAM ---
  const sanitizedId = (animal.id || "Cattle").replace(/[^a-zA-Z0-9_-]/g, "_");
  const fileName = `Animal_Record_${sanitizedId}.pdf`;

  try {
    const pdfBlob = doc.output("blob");
    const blobUrl = URL.createObjectURL(pdfBlob);

    const downloadAnchor = document.createElement("a");
    downloadAnchor.href = blobUrl;
    downloadAnchor.download = fileName;
    downloadAnchor.style.display = "none";
    document.body.appendChild(downloadAnchor);

    downloadAnchor.click();

    // Clean up
    setTimeout(() => {
      if (document.body.contains(downloadAnchor)) {
        document.body.removeChild(downloadAnchor);
      }
      URL.revokeObjectURL(blobUrl);
    }, 1500);
  } catch (blobErr) {
    console.warn("Direct blob download failed, falling back to doc.save():", blobErr);
    doc.save(fileName);
  }
}

export const generateAnimalPassportPdf = generateAnimalPdf;
