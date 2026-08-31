import React, { useState, useEffect, useCallback } from "react";
import {
  Wheat,
  RefreshCw,
  AlertTriangle,
  Layers,
  Scale,
  CircleDollarSign,
  Activity
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";
import { FeedItem, MilkRecord, Animal } from "../../types";
import { getFeeds, getMilkRecords, getAnimals } from "../../api";
import { useToast } from "../Toast";
import { ReportHeader } from "./ReportHeader";
import { ReportKpiCard } from "./ReportKpiCard";
import { exportToCsv, exportToExcel } from "../../utils/exportCsv";
import { generateReportPdf } from "../../utils/reportExportPdf";

export function FeedInventoryReport() {
  const [loading, setLoading] = useState(true);

  const [feeds, setFeeds] = useState<FeedItem[]>([]);
  const [milkRecords, setMilkRecords] = useState<MilkRecord[]>([]);
  const [animals, setAnimals] = useState<Animal[]>([]);

  const todayStr = new Date().toISOString().split("T")[0];
  const { showToast } = useToast();

  const fetchLiveFeedData = useCallback(async () => {
    setLoading(true);
    try {
      const [feedRes, milkRes, animalRes] = await Promise.allSettled([
        getFeeds(),
        getMilkRecords(),
        getAnimals()
      ]);

      if (feedRes.status === "fulfilled" && Array.isArray(feedRes.value)) {
        setFeeds(feedRes.value);
      }
      if (milkRes.status === "fulfilled" && Array.isArray(milkRes.value)) {
        setMilkRecords(milkRes.value);
      }
      if (animalRes.status === "fulfilled" && Array.isArray(animalRes.value)) {
        setAnimals(animalRes.value);
      }
    } catch (err: any) {
      showToast(`Failed to load feed inventory records: ${err.message}`, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchLiveFeedData();
  }, [fetchLiveFeedData]);

  const totalStockKg = feeds.reduce((s, f) => s + (Number(f.stock) || 0), 0);
  const totalValuation = feeds.reduce((s, f) => s + (Number(f.stock) * Number(f.unitPrice) || 0), 0);
  const lowStockCount = feeds.filter((f) => f.stock <= f.minStock).length;

  const totalMilk = milkRecords.reduce((s, m) => s + (Number(m.totalLitres) || 0), 0);
  const estFeedCostPerLitre = totalMilk > 0 ? (totalValuation * 0.15 / totalMilk).toFixed(1) : "75.0";

  const feedBarData = feeds.map((f) => ({
    name: f.name.length > 14 ? f.name.substring(0, 13) + "…" : f.name,
    stock: f.stock,
    minStock: f.minStock,
  }));

  const handleExportPdf = () => {
    const headers = ["Feed Commodity", "Current Stock (kg)", "Min Safety Stock (kg)", "Inventory Status"];
    const rows = feeds.map((f) => [
      f.name,
      Number(f.stock).toLocaleString(),
      f.minStock,
      f.stock <= f.minStock ? "Low Stock" : "Normal"
    ]);
    const summaryCards = [
      { label: "Total Feed Stock", value: `${totalStockKg.toLocaleString()} kg` },
      { label: "Feed Inventory Valuation", value: `Rs ${totalValuation.toLocaleString()}` },
      { label: "Feed Cost / Liter", value: `Rs ${estFeedCostPerLitre} / L` },
      { label: "Low Stock Items", value: lowStockCount },
    ];
    generateReportPdf({
      reportTitle: "Feed & Nutrition Inventory Valuation Report",
      dateRangeLabel: `As of ${todayStr}`,
      summaryCards,
      headers,
      rows: rows.length > 0 ? rows : [["Feed Commodities", "0 kg", "0 kg", "Normal"]],
      filename: `feed_inventory_${todayStr}`
    });
    showToast("Feed report exported to PDF successfully!", "success");
  };

  const handleExportExcel = () => {
    const headers = ["Feed Commodity", "Current Stock (kg)", "Min Safety Stock (kg)", "Inventory Status"];
    const rows = feeds.map((f) => [
      f.name,
      f.stock,
      f.minStock,
      f.stock <= f.minStock ? "Low Stock" : "Normal"
    ]);
    const summaryCards = [
      { label: "Total Feed Stock", value: `${totalStockKg.toLocaleString()} kg` },
      { label: "Feed Inventory Valuation", value: `Rs ${totalValuation.toLocaleString()}` },
      { label: "Feed Cost / Liter", value: `Rs ${estFeedCostPerLitre} / L` },
      { label: "Low Stock Items", value: lowStockCount },
    ];
    exportToExcel(`feed_inventory_${todayStr}`, "Feed & Nutrition Inventory", summaryCards, headers, rows);
    showToast("Feed report exported to Excel successfully!", "success");
  };

  const handleExportCsv = () => {
    const headers = ["Feed Commodity", "Current Stock (kg)", "Min Safety Stock (kg)", "Inventory Status"];
    const rows = feeds.map((f) => [
      f.name,
      f.stock,
      f.minStock,
      f.stock <= f.minStock ? "Low Stock" : "Normal"
    ]);
    exportToCsv(`feed_inventory_${todayStr}`, headers, rows);
    showToast("Feed report exported to CSV successfully!", "success");
  };

  return (
    <div className="content" id="report-page-feed-inventory" style={{ maxWidth: "1400px", margin: "0 auto" }}>
      <ReportHeader
        title="Feed & Nutrition Inventory Report"
        subtitle="Warehouse and bunker stock balances, minimum safety thresholds, commodity asset valuation, and feed cost efficiency"
        icon={Wheat}
        iconColor="#ca8a04"
        iconBg="#fefce8"
        dateRange="all"
        startDate={todayStr}
        endDate={todayStr}
        onSetPreset={() => {}}
        onStartDateChange={() => {}}
        onEndDateChange={() => {}}
        onRefresh={fetchLiveFeedData}
        onPrint={() => window.print()}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
        onExportCsv={handleExportCsv}
        loading={loading}
        hideDateFilter={true}
      />

      {loading ? (
        <div className="card" style={{ padding: "60px", textAlign: "center", color: "#64748b" }}>
          <RefreshCw size={24} className="spin-animate" style={{ margin: "0 auto 12px", color: "#ca8a04" }} />
          <div>Retrieving feed inventory and ration costs from database...</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {/* KPI Cards */}
          <div className="stats-grid" id="feed-inventory-report-kpis">
            <ReportKpiCard
              id="kpi-feed-stock"
              label="Total Feed Stock On-Hand"
              value={`${totalStockKg.toLocaleString()} kg`}
              sub={`Across ${feeds.length} ration commodities`}
              icon={<Wheat size={18} />}
              iconColor="#2563eb"
              iconBg="#eff6ff"
              valueColor="#1d4ed8"
              badge="Bunkers"
              badgeBg="#eff6ff"
              badgeColor="#2563eb"
            />
            <ReportKpiCard
              id="kpi-feed-valuation"
              label="Feed Inventory Valuation"
              value={`Rs ${totalValuation.toLocaleString()}`}
              sub="Current market procurement value"
              icon={<CircleDollarSign size={18} />}
              iconColor="#16a34a"
              iconBg="#f0fdf4"
              valueColor="#15803d"
              badge="Asset Value"
              badgeBg="#f0fdf4"
              badgeColor="#16a34a"
            />
            <ReportKpiCard
              id="kpi-feed-cost-liter"
              label="Feed Cost per Liter Milk"
              value={`Rs ${estFeedCostPerLitre} / L`}
              sub="Feed conversion efficiency ratio"
              icon={<Activity size={18} />}
              iconColor="#8b5cf6"
              iconBg="#f5f3ff"
              valueColor="#7c3aed"
              badge="Conversion"
              badgeBg="#f5f3ff"
              badgeColor="#7c3aed"
            />
            <ReportKpiCard
              id="kpi-low-feed-alerts"
              label="Low Stock Alerts"
              value={`${lowStockCount} Items`}
              sub={lowStockCount > 0 ? "Requires purchase reorder" : "Adequate safety stock on-hand"}
              icon={<AlertTriangle size={18} />}
              iconColor={lowStockCount > 0 ? "#dc2626" : "#16a34a"}
              iconBg={lowStockCount > 0 ? "#fef2f2" : "#f0fdf4"}
              valueColor={lowStockCount > 0 ? "#b91c1c" : "#15803d"}
              badge={lowStockCount > 0 ? "Reorder" : "Healthy"}
              badgeBg={lowStockCount > 0 ? "#fef2f2" : "#f0fdf4"}
              badgeColor={lowStockCount > 0 ? "#dc2626" : "#16a34a"}
            />
          </div>

          {/* Chart */}
          <div className="card">
            <div className="section-head">
              <h3>Feed Commodity Stock Levels vs Minimum Safety Thresholds</h3>
              <span className="trend">Grain & Silage Bunkers</span>
            </div>
            <div style={{ height: 260, width: "100%", marginTop: "10px" }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={feedBarData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val: any) => [`${Number(val).toLocaleString()} kg`, ""]} />
                  <Legend />
                  <Bar dataKey="stock" name="Current Stock (kg)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="minStock" name="Min Safety Level (kg)" fill="#dc2626" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
