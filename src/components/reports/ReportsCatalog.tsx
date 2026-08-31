import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Droplets,
  CircleDollarSign,
  Users,
  Egg,
  HeartPulse,
  Wheat,
  Boxes,
  ArrowRight,
  Sparkles,
  FileSpreadsheet,
  Download,
  Calendar,
  CheckCircle2,
  TrendingUp,
  ShieldAlert,
  Layers,
  Activity,
  ArrowLeft
} from "lucide-react";

export interface ReportCardInfo {
  id: string;
  title: string;
  category: string;
  route: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  accentColor: string;
  badge: string;
  description: string;
  keyMetrics: string[];
  exportFormats: string[];
}

export const REPORT_CARDS: ReportCardInfo[] = [
  {
    id: "milk-production",
    title: "Milk Production & Quality Audit",
    category: "Production & Sales",
    route: "/reports/milk-production",
    icon: Droplets,
    iconBg: "#eff6ff",
    iconColor: "#2563eb",
    accentColor: "#2563eb",
    badge: "Daily Yields & Quality",
    description: "Daily milk collection volume, morning and evening sessions, fat and SNF composition analysis, gross farm revenue projections, and individual cow production registers.",
    keyMetrics: ["Daily Harvest Totals", "Morning / Evening Split", "Fat & SNF Quality", "Cow Yield Averages"],
    exportFormats: ["PDF", "Excel", "CSV"]
  },
  {
    id: "profit-loss",
    title: "Profit & Loss (P&L) Statement",
    category: "Financial Management",
    route: "/reports/profit-loss",
    icon: CircleDollarSign,
    iconBg: "#f0fdf4",
    iconColor: "#16a34a",
    accentColor: "#16a34a",
    badge: "Revenue & Margins",
    description: "Comprehensive financial cashflow, operating revenue streams, feed and veterinary expense allocation, and net operating profit margin.",
    keyMetrics: ["Total Income & Expenses", "Net Operating Margin", "Expense Breakdown", "Monthly Dynamics"],
    exportFormats: ["PDF", "Excel", "CSV"]
  },
  {
    id: "herd-demographics",
    title: "Herd Demographics & Census",
    category: "Livestock Management",
    route: "/reports/herd-demographics",
    icon: Users,
    iconBg: "#f5f3ff",
    iconColor: "#7c3aed",
    accentColor: "#7c3aed",
    badge: "Livestock Inventory",
    description: "Complete cattle demographic census, automated exact age calculations, breed distribution, parity, lactation status breakdown, and barn housing distribution.",
    keyMetrics: ["Total Herd Count", "Lactation Statuses", "Breed Distribution", "Calculated Exact Ages"],
    exportFormats: ["PDF", "Excel", "CSV"]
  },
  {
    id: "breeding",
    title: "Breeding & AI Performance",
    category: "Reproduction & Genetics",
    route: "/reports/breeding",
    icon: Egg,
    iconBg: "#fffbeb",
    iconColor: "#d97706",
    accentColor: "#d97706",
    badge: "Conception & Calvings",
    description: "Artificial insemination success rates, pregnancy diagnosis outcomes, heat cycle tracking, repeat service analysis, and delivery & calf birth records.",
    keyMetrics: ["AI Conception Rate", "Confirmed Pregnancies", "Pending PD Checks", "Calving Birth Registry"],
    exportFormats: ["PDF", "Excel", "CSV"]
  },
  {
    id: "veterinary",
    title: "Veterinary Health & Clinical Care",
    category: "Clinical & Bio-Security",
    route: "/reports/veterinary",
    icon: HeartPulse,
    iconBg: "#fef2f2",
    iconColor: "#dc2626",
    accentColor: "#dc2626",
    badge: "Clinical & Withholding",
    description: "Clinical treatments log, disease and condition diagnosis frequency, drug milk withdrawal safety compliance holds, medical costs, and herd vaccination programs.",
    keyMetrics: ["Active Clinical Cases", "Withdrawal Safety Holds", "Total Health Expense", "Vaccination Programs"],
    exportFormats: ["PDF", "Excel", "CSV"]
  },
  {
    id: "feed-inventory",
    title: "Feed & Nutrition Inventory",
    category: "Feed & Rationing",
    route: "/reports/feed-inventory",
    icon: Wheat,
    iconBg: "#fefce8",
    iconColor: "#ca8a04",
    accentColor: "#ca8a04",
    badge: "Bunker Stock & Rations",
    description: "Warehouse and bunker feed stock balances, minimum safety stock thresholds, inventory asset valuation, procurement rates, and feed cost efficiency per liter of milk.",
    keyMetrics: ["Total Stock On-Hand", "Inventory Asset Value", "Feed Cost per Liter", "Low-Stock Alerts"],
    exportFormats: ["PDF", "Excel", "CSV"]
  },
  {
    id: "medicine-inventory",
    title: "Medicines & General Supplies",
    category: "Dispensary & Supplies",
    route: "/reports/medicine-inventory",
    icon: Boxes,
    iconBg: "#faf5ff",
    iconColor: "#9333ea",
    accentColor: "#9333ea",
    badge: "Pharmacy & Dispensary",
    description: "Veterinary pharmacy dispensary stock, batch tracking, unit valuation, low-stock alerts, drug withdrawal periods, and shelf-life expiry audit.",
    keyMetrics: ["Dispensary SKUs", "Pharmacy Valuation", "Total Stock Units", "Expiry & Batch Tracking"],
    exportFormats: ["PDF", "Excel", "CSV"]
  }
];

export function ReportsCatalog({ onNavigate }: { onNavigate?: (page: string) => void }) {
  const navigate = useNavigate();

  const handleCardClick = (route: string) => {
    navigate(route);
  };

  return (
    <div className="content" id="reports-catalog-page" style={{ maxWidth: "1400px", margin: "0 auto", paddingBottom: "40px" }}>
      {/* Catalog Header */}
      <div className="page-header module-page-header" style={{ marginBottom: "24px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                background: "#eff6ff",
                color: "#2563eb",
              }}
            >
              <BarChart3 size={20} />
            </div>
            <h2 className="module-page-title" style={{ margin: 0, fontSize: "22px", fontWeight: "700", color: "#0f172a" }}>
              Farm Reports & Analytics Catalog
            </h2>
          </div>
          <p className="module-page-subtitle" style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
            Select an official farm report module to view performance audits, compliance records, and detailed analytics
          </p>
        </div>

        <div className="page-actions module-header-actions">
          <button
            className="secondary"
            id="btn-catalog-back-dashboard"
            onClick={() => {
              if (onNavigate) {
                onNavigate("Dashboard");
              } else {
                navigate("/dashboard");
              }
            }}
            title="Return to Main Dashboard"
            style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
          >
            <ArrowLeft size={15} /> Back to Dashboard
          </button>
        </div>
      </div>

      {/* Catalog Grid of 7 Standalone Cards */}
      <div
        id="reports-catalog-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))",
          gap: "20px",
        }}
      >
        {REPORT_CARDS.map((card, index) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              id={`report-card-${card.id}`}
              onClick={() => handleCardClick(card.route)}
              style={{
                background: "#ffffff",
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.03)",
                padding: "20px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                cursor: "pointer",
                transition: "transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease",
                position: "relative",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-3px)";
                e.currentTarget.style.boxShadow = "0 10px 25px -5px rgba(0, 0, 0, 0.08), 0 8px 10px -6px rgba(0, 0, 0, 0.04)";
                e.currentTarget.style.borderColor = card.accentColor;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.03)";
                e.currentTarget.style.borderColor = "#e2e8f0";
              }}
            >
              <div>
                {/* Top Row: Icon + Category Badge */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
                  <div
                    style={{
                      width: "44px",
                      height: "44px",
                      borderRadius: "10px",
                      background: card.iconBg,
                      color: card.iconColor,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "inset 0 0 0 1px rgba(0, 0, 0, 0.05)",
                    }}
                  >
                    <Icon size={22} />
                  </div>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: "700",
                      padding: "4px 8px",
                      borderRadius: "6px",
                      background: "#f8fafc",
                      color: "#475569",
                      border: "1px solid #e2e8f0",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    {card.category}
                  </span>
                </div>

                {/* Title & Badge */}
                <h3
                  style={{
                    fontSize: "17px",
                    fontWeight: "700",
                    color: "#0f172a",
                    marginBottom: "8px",
                    lineHeight: "1.3",
                  }}
                >
                  {card.title}
                </h3>

                {/* Description */}
                <p
                  style={{
                    fontSize: "13px",
                    color: "#64748b",
                    lineHeight: "1.55",
                    marginBottom: "16px",
                    minHeight: "58px",
                  }}
                >
                  {card.description}
                </p>

                {/* Key Metrics Chips */}
                <div style={{ marginBottom: "18px" }}>
                  <div style={{ fontSize: "11px", fontWeight: "700", color: "#94a3b8", textTransform: "uppercase", marginBottom: "6px", letterSpacing: "0.5px" }}>
                    Included Insights
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {card.keyMetrics.map((metric) => (
                      <span
                        key={metric}
                        style={{
                          fontSize: "11px",
                          fontWeight: "500",
                          color: "#334155",
                          background: "#f1f5f9",
                          padding: "3px 8px",
                          borderRadius: "4px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <CheckCircle2 size={11} style={{ color: card.accentColor }} />
                        {metric}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Card Footer: Export Formats & Open Link */}
              <div
                style={{
                  borderTop: "1px solid #f1f5f9",
                  paddingTop: "14px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                  <span style={{ fontSize: "11px", color: "#94a3b8", fontWeight: "600" }}>Exports:</span>
                  {card.exportFormats.map((fmt) => (
                    <span
                      key={fmt}
                      style={{
                        fontSize: "10px",
                        fontWeight: "700",
                        color: "#475569",
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        padding: "1px 5px",
                        borderRadius: "3px",
                      }}
                    >
                      {fmt}
                    </span>
                  ))}
                </div>

                <Link
                  to={card.route}
                  id={`link-open-report-${card.id}`}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "13px",
                    fontWeight: "600",
                    color: card.accentColor,
                    textDecoration: "none",
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                  }}
                >
                  View Report <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
