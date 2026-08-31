import React from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  RefreshCw,
  Printer,
  FileSpreadsheet,
  Download,
  FileText,
  ChevronRight
} from "lucide-react";

export type DatePreset =
  | "today"
  | "yesterday"
  | "7d"
  | "this_week"
  | "last_week"
  | "30d"
  | "this_month"
  | "last_month"
  | "this_year"
  | "last_year"
  | "all"
  | "custom";

interface ReportHeaderProps {
  title: string;
  subtitle: string;
  icon: React.ElementType;
  iconColor?: string;
  iconBg?: string;
  dateRange: DatePreset;
  startDate: string;
  endDate: string;
  onSetPreset: (preset: DatePreset) => void;
  onStartDateChange: (val: string) => void;
  onEndDateChange: (val: string) => void;
  onRefresh: () => void;
  onPrint: () => void;
  onExportExcel: () => void;
  onExportPdf: () => void;
  onExportCsv?: () => void;
  loading?: boolean;
  hideDateFilter?: boolean;
}

export function ReportHeader({
  title,
  subtitle,
  icon: Icon,
  iconColor = "#2563eb",
  iconBg = "#eff6ff",
  dateRange,
  startDate,
  endDate,
  onSetPreset,
  onStartDateChange,
  onEndDateChange,
  onRefresh,
  onPrint,
  onExportExcel,
  onExportPdf,
  onExportCsv,
  loading = false,
  hideDateFilter = false,
}: ReportHeaderProps) {
  const navigate = useNavigate();

  return (
    <div style={{ marginBottom: "20px" }}>
      {/* Breadcrumbs Navigation */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          fontSize: "12px",
          color: "#64748b",
          marginBottom: "12px",
          fontWeight: "500",
        }}
      >
        <button
          onClick={() => navigate("/reports")}
          style={{
            background: "none",
            border: "none",
            color: "#2563eb",
            cursor: "pointer",
            padding: 0,
            fontSize: "12px",
            fontWeight: "600",
          }}
        >
          Reports Catalog
        </button>
        <ChevronRight size={13} style={{ color: "#94a3b8" }} />
        <span style={{ color: "#0f172a", fontWeight: "600" }}>{title}</span>
      </div>

      {/* Title & Action Buttons Bar */}
      <div className="page-header module-page-header" style={{ marginBottom: "16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              background: iconBg,
              color: iconColor,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon size={22} />
          </div>
          <div>
            <h2 className="module-page-title" style={{ margin: 0, fontSize: "20px", fontWeight: "700", color: "#0f172a" }}>
              {title}
            </h2>
            <p className="module-page-subtitle" style={{ margin: 0, color: "#64748b", fontSize: "13px" }}>
              {subtitle}
            </p>
          </div>
        </div>

        <div className="page-actions module-header-actions" style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            className="secondary"
            id="btn-back-to-catalog"
            onClick={() => navigate("/reports")}
            title="Return to Reports Catalog"
            style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
          >
            <ArrowLeft size={15} /> Back to Catalog
          </button>
          <button
            className="secondary"
            id="btn-refresh-report-data"
            onClick={onRefresh}
            disabled={loading}
            title="Reload live dataset"
            style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
          >
            <RefreshCw size={15} className={loading ? "spin-animate" : ""} /> Refresh
          </button>
          <button
            className="secondary"
            id="btn-print-report-page"
            onClick={onPrint}
            title="Print this report"
            style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
          >
            <Printer size={15} /> Print
          </button>
          <button
            className="secondary"
            id="btn-export-report-excel"
            onClick={onExportExcel}
            title="Export as Excel Spreadsheet"
            style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
          >
            <FileSpreadsheet size={15} /> Excel
          </button>
          {onExportCsv && (
            <button
              className="secondary"
              id="btn-export-report-csv"
              onClick={onExportCsv}
              title="Export as CSV"
              style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
            >
              <FileText size={15} /> CSV
            </button>
          )}
          <button
            className="primary"
            id="btn-export-report-pdf"
            onClick={onExportPdf}
            title="Export official PDF report"
            style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
          >
            <Download size={15} /> Export PDF
          </button>
        </div>
      </div>

      {/* Date Filter Toolbar (if not hidden) */}
      {!hideDateFilter && (
        <div
          className="card"
          style={{
            padding: "12px 16px",
            background: "#ffffff",
            borderRadius: "10px",
            border: "1px solid #e2e8f0",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
            {/* Quick Presets */}
            <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
              <span style={{ fontSize: "13px", fontWeight: "700", color: "#334155", display: "flex", alignItems: "center", gap: "4px" }}>
                <Calendar size={14} /> Period:
              </span>
              <button className={dateRange === "today" ? "chip active" : "chip"} onClick={() => onSetPreset("today")}>
                Today
              </button>
              <button className={dateRange === "yesterday" ? "chip active" : "chip"} onClick={() => onSetPreset("yesterday")}>
                Yesterday
              </button>
              <button className={dateRange === "7d" ? "chip active" : "chip"} onClick={() => onSetPreset("7d")}>
                Last 7 Days
              </button>
              <button className={dateRange === "this_week" ? "chip active" : "chip"} onClick={() => onSetPreset("this_week")}>
                This Week
              </button>
              <button className={dateRange === "30d" ? "chip active" : "chip"} onClick={() => onSetPreset("30d")}>
                Last 30 Days
              </button>
              <button className={dateRange === "this_month" ? "chip active" : "chip"} onClick={() => onSetPreset("this_month")}>
                This Month
              </button>
              <button className={dateRange === "last_month" ? "chip active" : "chip"} onClick={() => onSetPreset("last_month")}>
                Last Month
              </button>
              <button className={dateRange === "this_year" ? "chip active" : "chip"} onClick={() => onSetPreset("this_year")}>
                This Year
              </button>
              <button className={dateRange === "all" ? "chip active" : "chip"} onClick={() => onSetPreset("all")}>
                All Time
              </button>
            </div>

            {/* Custom Date Pickers */}
            <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
              <span style={{ fontSize: "12px", fontWeight: "600", color: "#64748b" }}>From:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => onStartDateChange(e.target.value)}
                style={{ padding: "5px 10px", fontSize: "13px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
              />
              <span style={{ fontSize: "12px", fontWeight: "600", color: "#64748b" }}>To:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => onEndDateChange(e.target.value)}
                style={{ padding: "5px 10px", fontSize: "13px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
