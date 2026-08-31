import React, { useState, useEffect, useCallback } from "react";
import {
  Boxes,
  RefreshCw,
  AlertTriangle,
  Syringe,
  ShieldCheck,
  CircleDollarSign,
  Package
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";
import { MedicineItem } from "../../types";
import { getMedicines } from "../../api";
import { useToast } from "../Toast";
import { ReportHeader } from "./ReportHeader";
import { ReportKpiCard } from "./ReportKpiCard";
import { exportToCsv, exportToExcel } from "../../utils/exportCsv";
import { generateReportPdf } from "../../utils/reportExportPdf";

const CHART_COLORS = [
  "#2563eb",
  "#16a34a",
  "#d97706",
  "#dc2626",
  "#8b5cf6",
  "#06b6d4",
  "#ec4899",
  "#475569"
];

export function MedicineInventoryReport() {
  const [loading, setLoading] = useState(true);

  const [medicines, setMedicines] = useState<MedicineItem[]>([]);
  const todayStr = new Date().toISOString().split("T")[0];
  const { showToast } = useToast();

  const fetchLiveMedicines = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getMedicines();
      if (Array.isArray(data)) {
        setMedicines(data);
      }
    } catch (err: any) {
      showToast(`Failed to load dispensary medicines: ${err.message}`, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchLiveMedicines();
  }, [fetchLiveMedicines]);

  const totalUnits = medicines.reduce((s, m) => s + (Number(m.quantity) || 0), 0);
  const totalMedValuation = medicines.reduce((s, m) => s + (Number(m.quantity) * Number(m.unitPrice) || 0), 0);
  const lowMedStock = medicines.filter((m) => m.quantity <= 5).length;

  const categoryMap: Record<string, number> = {};
  medicines.forEach((m) => {
    const cat = m.category || "General";
    categoryMap[cat] = (categoryMap[cat] || 0) + (Number(m.quantity) || 0);
  });

  const categoryPieData = Object.entries(categoryMap).map(([name, value], idx) => ({
    name,
    value,
    color: CHART_COLORS[idx % CHART_COLORS.length],
  }));

  const handleExportPdf = () => {
    const headers = ["Drug Category", "Stock Units On-Hand", "Category Share (%)"];
    const rows = categoryPieData.map((c) => [
      c.name,
      `${c.value} Units`,
      totalUnits > 0 ? `${((c.value / totalUnits) * 100).toFixed(1)}%` : "0%"
    ]);
    const summaryCards = [
      { label: "Total Pharmacy SKUs", value: medicines.length },
      { label: "Stock Units On-Hand", value: `${totalUnits} Units` },
      { label: "Dispensary Valuation", value: `Rs ${totalMedValuation.toLocaleString()}` },
      { label: "Low Stock Items", value: lowMedStock },
    ];
    generateReportPdf({
      reportTitle: "Veterinary Supplies & Medicine Inventory Report",
      dateRangeLabel: `As of ${todayStr}`,
      summaryCards,
      headers,
      rows: rows.length > 0 ? rows : [["Pharmacy Supplies", "0 Units", "0%"]],
      filename: `medicine_inventory_${todayStr}`
    });
    showToast("Medicine report exported to PDF successfully!", "success");
  };

  const handleExportExcel = () => {
    const headers = ["Drug Category", "Stock Units On-Hand", "Category Share (%)"];
    const rows = categoryPieData.map((c) => [
      c.name,
      c.value,
      totalUnits > 0 ? `${((c.value / totalUnits) * 100).toFixed(1)}%` : "0%"
    ]);
    const summaryCards = [
      { label: "Total Pharmacy SKUs", value: medicines.length },
      { label: "Stock Units On-Hand", value: `${totalUnits} Units` },
      { label: "Dispensary Valuation", value: `Rs ${totalMedValuation.toLocaleString()}` },
      { label: "Low Stock Items", value: lowMedStock },
    ];
    exportToExcel(`medicine_inventory_${todayStr}`, "Medicine Inventory Report", summaryCards, headers, rows);
    showToast("Medicine report exported to Excel successfully!", "success");
  };

  const handleExportCsv = () => {
    const headers = ["Drug Category", "Stock Units On-Hand", "Category Share (%)"];
    const rows = categoryPieData.map((c) => [
      c.name,
      c.value,
      totalUnits > 0 ? `${((c.value / totalUnits) * 100).toFixed(1)}%` : "0%"
    ]);
    exportToCsv(`medicine_inventory_${todayStr}`, headers, rows);
    showToast("Medicine report exported to CSV successfully!", "success");
  };

  return (
    <div className="content" id="report-page-medicine-inventory" style={{ maxWidth: "1400px", margin: "0 auto" }}>
      <ReportHeader
        title="Medicines & Supplies Inventory Report"
        subtitle="Dispensary stock valuation, batch numbering, unit balances, drug safety withdrawal windows, and shelf-life expiry"
        icon={Boxes}
        iconColor="#9333ea"
        iconBg="#faf5ff"
        dateRange="all"
        startDate={todayStr}
        endDate={todayStr}
        onSetPreset={() => {}}
        onStartDateChange={() => {}}
        onEndDateChange={() => {}}
        onRefresh={fetchLiveMedicines}
        onPrint={() => window.print()}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
        onExportCsv={handleExportCsv}
        loading={loading}
        hideDateFilter={true}
      />

      {loading ? (
        <div className="card" style={{ padding: "60px", textAlign: "center", color: "#64748b" }}>
          <RefreshCw size={24} className="spin-animate" style={{ margin: "0 auto 12px", color: "#9333ea" }} />
          <div>Accessing pharmacy dispensary inventory from database...</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {/* KPI Cards */}
          <div className="stats-grid" id="medicine-inventory-report-kpis">
            <ReportKpiCard
              id="kpi-total-skus"
              label="Total Pharmacy SKUs"
              value={`${medicines.length} Items`}
              sub="Active veterinary dispensary items"
              icon={<Boxes size={18} />}
              iconColor="#2563eb"
              iconBg="#eff6ff"
              valueColor="#1d4ed8"
              badge="Dispensary"
              badgeBg="#eff6ff"
              badgeColor="#2563eb"
            />
            <ReportKpiCard
              id="kpi-pharmacy-valuation"
              label="Dispensary Stock Valuation"
              value={`Rs ${totalMedValuation.toLocaleString()}`}
              sub="Total pharmacy asset value"
              icon={<CircleDollarSign size={18} />}
              iconColor="#16a34a"
              iconBg="#f0fdf4"
              valueColor="#15803d"
              badge="Valuation"
              badgeBg="#f0fdf4"
              badgeColor="#16a34a"
            />
            <ReportKpiCard
              id="kpi-stock-units"
              label="Total Stock Units"
              value={`${totalUnits} Units`}
              sub="Vials, boluses, vaccines & bottles"
              icon={<Syringe size={18} />}
              iconColor="#8b5cf6"
              iconBg="#f5f3ff"
              valueColor="#7c3aed"
              badge="Stock Level"
              badgeBg="#f5f3ff"
              badgeColor="#7c3aed"
            />
            <ReportKpiCard
              id="kpi-low-med-alerts"
              label="Low Stock Medicines"
              value={`${lowMedStock} Items`}
              sub={lowMedStock > 0 ? "≤ 5 units remaining in stock" : "Adequate pharmacy reserve"}
              icon={<AlertTriangle size={18} />}
              iconColor={lowMedStock > 0 ? "#dc2626" : "#16a34a"}
              iconBg={lowMedStock > 0 ? "#fef2f2" : "#f0fdf4"}
              valueColor={lowMedStock > 0 ? "#b91c1c" : "#15803d"}
              badge={lowMedStock > 0 ? "Critical" : "Adequate"}
              badgeBg={lowMedStock > 0 ? "#fef2f2" : "#f0fdf4"}
              badgeColor={lowMedStock > 0 ? "#dc2626" : "#16a34a"}
            />
          </div>

          {/* Chart */}
          <div className="card">
            <div className="section-head">
              <h3>Medicines Stock Units by Drug Category</h3>
              <span className="trend">Pharmacy Composition</span>
            </div>
            <div style={{ height: 260, width: "100%", marginTop: "10px" }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value">
                    {categoryPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: any) => [`${val} units`, ""]} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
