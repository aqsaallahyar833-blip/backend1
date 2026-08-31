import React, { ReactNode } from "react";

export interface ReportKpiCardProps {
  id?: string;
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon?: ReactNode;
  iconBg?: string;
  iconColor?: string;
  valueColor?: string;
  badge?: string;
  badgeBg?: string;
  badgeColor?: string;
  className?: string;
}

export function ReportKpiCard({
  id,
  label,
  value,
  sub,
  icon,
  iconBg = "#eff6ff",
  iconColor = "#2563eb",
  valueColor,
  badge,
  badgeBg = "#f1f5f9",
  badgeColor = "#475569",
  className = "",
}: ReportKpiCardProps) {
  return (
    <div
      id={id}
      className={`report-kpi-card stat-card ${className}`}
      style={{
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: "12px",
        padding: "16px 18px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        boxShadow: "0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02)",
        transition: "all 0.18s ease",
        position: "relative",
        overflow: "hidden",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-2px)";
        e.currentTarget.style.boxShadow = "0 8px 20px -4px rgba(0, 0, 0, 0.07), 0 4px 8px -4px rgba(0, 0, 0, 0.04)";
        e.currentTarget.style.borderColor = "#cbd5e1";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02)";
        e.currentTarget.style.borderColor = "#e2e8f0";
      }}
    >
      {/* Top Header: Icon / Badge & Label */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {icon && (
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "9px",
                background: iconBg,
                color: iconColor,
                display: "grid",
                placeItems: "center",
                flexShrink: 0,
                boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.04)",
              }}
            >
              {icon}
            </div>
          )}
          <div
            className="stat-label"
            style={{
              fontSize: "12px",
              fontWeight: "600",
              color: "#64748b",
              lineHeight: "1.2",
              letterSpacing: "-0.01em",
            }}
          >
            {label}
          </div>
        </div>

        {badge && (
          <span
            style={{
              fontSize: "10px",
              fontWeight: "700",
              padding: "3px 8px",
              borderRadius: "6px",
              background: badgeBg,
              color: badgeColor,
              letterSpacing: "0.02em",
              textTransform: "uppercase",
            }}
          >
            {badge}
          </span>
        )}
      </div>

      {/* Main Metric Value */}
      <div
        className="stat-value"
        style={{
          fontFamily: "Manrope, Inter, system-ui, sans-serif",
          fontSize: "22px",
          fontWeight: "800",
          color: valueColor || "#0f172a",
          letterSpacing: "-0.03em",
          lineHeight: "1.25",
          marginTop: "2px",
          marginBottom: sub ? "6px" : "0",
        }}
      >
        {value}
      </div>

      {/* Subtitle / Context Metadata */}
      {sub && (
        <div
          className="stat-sub"
          style={{
            fontSize: "11px",
            color: "#64748b",
            fontWeight: "500",
            lineHeight: "1.35",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            borderTop: "1px dashed #f1f5f9",
            paddingTop: "6px",
            marginTop: "4px",
          }}
        >
          {sub}
        </div>
      )}
    </div>
  );
}
