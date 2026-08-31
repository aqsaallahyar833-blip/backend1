import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Droplets,
  RefreshCw,
  TrendingUp,
  Award,
  AlertCircle,
  CircleDollarSign,
  Activity
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";
import { Animal, MilkRecord } from "../../types";
import { getMilkRecords, getAnimals } from "../../api";
import { useToast } from "../Toast";
import { ReportHeader, DatePreset } from "./ReportHeader";
import { ReportKpiCard } from "./ReportKpiCard";
import { exportToCsv, exportToExcel } from "../../utils/exportCsv";
import { generateReportPdf } from "../../utils/reportExportPdf";

export function MilkProductionReport() {
  const [dateRange, setDateRange] = useState<DatePreset>("30d");
  const [loading, setLoading] = useState(true);

  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];

  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split("T")[0];
  });
  const [endDate, setEndDate] = useState(todayStr);

  const [milkRecords, setMilkRecords] = useState<MilkRecord[]>([]);
  const [animals, setAnimals] = useState<Animal[]>([]);

  const { showToast } = useToast();

  const fetchLiveMilkData = useCallback(async () => {
    setLoading(true);
    try {
      const [milkRes, animalRes] = await Promise.allSettled([
        getMilkRecords(),
        getAnimals()
      ]);

      if (milkRes.status === "fulfilled" && Array.isArray(milkRes.value)) {
        setMilkRecords(milkRes.value);
      }
      if (animalRes.status === "fulfilled" && Array.isArray(animalRes.value)) {
        setAnimals(animalRes.value);
      }
    } catch (err: any) {
      showToast(`Failed to load milk production records: ${err.message}`, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchLiveMilkData();
  }, [fetchLiveMilkData]);

  const handleSetPreset = (preset: DatePreset) => {
    setDateRange(preset);
    const now = new Date();
    const currentToday = now.toISOString().split("T")[0];

    if (preset === "today") {
      setStartDate(currentToday);
      setEndDate(currentToday);
    } else if (preset === "yesterday") {
      const y = new Date();
      y.setDate(y.getDate() - 1);
      const yStr = y.toISOString().split("T")[0];
      setStartDate(yStr);
      setEndDate(yStr);
    } else if (preset === "7d") {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      setStartDate(d.toISOString().split("T")[0]);
      setEndDate(currentToday);
    } else if (preset === "this_week") {
      const d = new Date();
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      const monday = new Date(d.setDate(diff));
      setStartDate(monday.toISOString().split("T")[0]);
      setEndDate(currentToday);
    } else if (preset === "30d") {
      const d = new Date();
      d.setDate(d.getDate() - 30);
      setStartDate(d.toISOString().split("T")[0]);
      setEndDate(currentToday);
    } else if (preset === "this_month") {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      setStartDate(firstDay.toISOString().split("T")[0]);
      setEndDate(currentToday);
    } else if (preset === "last_month") {
      const firstDay = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth(), 0);
      setStartDate(firstDay.toISOString().split("T")[0]);
      setEndDate(lastDay.toISOString().split("T")[0]);
    } else if (preset === "this_year") {
      const firstDay = new Date(now.getFullYear(), 0, 1);
      setStartDate(firstDay.toISOString().split("T")[0]);
      setEndDate(currentToday);
    } else if (preset === "all") {
      setStartDate("2020-01-01");
      setEndDate(currentToday);
    }
  };

  const filteredMilk = useMemo(() => {
    return milkRecords.filter((m) => m.date >= startDate && m.date <= endDate);
  }, [milkRecords, startDate, endDate]);

  const totalHarvested = filteredMilk.reduce((s, m) => s + (Number(m.totalLitres) || 0), 0);
  const morningTotal = filteredMilk.reduce((s, m) => s + (Number(m.morningLitres) || 0), 0);
  const eveningTotal = filteredMilk.reduce((s, m) => s + (Number(m.eveningLitres) || 0), 0);

  const lactatingCount = animals.filter((a) => a.status === "Lactating").length || 1;
  const avgPerCowPerDay = filteredMilk.length > 0 ? (totalHarvested / filteredMilk.length).toFixed(1) : "0.0";
  const avgFat = filteredMilk.length > 0 ? (filteredMilk.reduce((s, m) => s + (Number(m.fatPercent) || 0), 0) / filteredMilk.length).toFixed(2) : "0.00";
  const avgSnf = filteredMilk.length > 0 ? (filteredMilk.reduce((s, m) => s + (Number(m.snfPercent) || 0), 0) / filteredMilk.length).toFixed(2) : "0.00";
  const grossRevenue = totalHarvested * 165;

  // Daily Trend Chart Data
  const dailyMap: Record<string, { date: string; morning: number; evening: number; total: number; revenue: number }> = {};
  filteredMilk.forEach((m) => {
    if (!dailyMap[m.date]) {
      dailyMap[m.date] = { date: m.date, morning: 0, evening: 0, total: 0, revenue: 0 };
    }
    dailyMap[m.date].morning += Number(m.morningLitres) || 0;
    dailyMap[m.date].evening += Number(m.eveningLitres) || 0;
    dailyMap[m.date].total += Number(m.totalLitres) || 0;
    dailyMap[m.date].revenue += (Number(m.totalLitres) || 0) * 165;
  });

  const dailyTrendData = Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date));

  // Quality Breakdown
  const standardCount = filteredMilk.filter((m) => m.quality === "Standard").length;
  const premiumCount = filteredMilk.filter((m) => m.quality === "Premium").length;
  const rejectedCount = filteredMilk.filter((m) => m.quality === "Rejected").length;

  const qualityPieData = [
    { name: "Premium Quality", value: premiumCount, color: "#16a34a" },
    { name: "Standard Grade", value: standardCount, color: "#2563eb" },
    { name: "Rejected / Withheld", value: rejectedCount, color: "#dc2626" },
  ].filter((d) => d.value > 0);

  // Export handlers
  const handleExportPdf = () => {
    const periodLabel = `${startDate} to ${endDate}`;
    const headers = ["Quality Grade", "Yield Volume (L)", "Share (%)", "Estimated Revenue (Rs)"];
    const rows = [
      ["Premium Quality", `${premiumCount > 0 ? (totalHarvested * (premiumCount / (filteredMilk.length || 1))).toFixed(0) : 0} L`, filteredMilk.length > 0 ? `${((premiumCount / filteredMilk.length) * 100).toFixed(1)}%` : "0%", `Rs ${((premiumCount > 0 ? totalHarvested * (premiumCount / (filteredMilk.length || 1)) : 0) * 165).toLocaleString()}`],
      ["Standard Grade", `${standardCount > 0 ? (totalHarvested * (standardCount / (filteredMilk.length || 1))).toFixed(0) : 0} L`, filteredMilk.length > 0 ? `${((standardCount / filteredMilk.length) * 100).toFixed(1)}%` : "0%", `Rs ${((standardCount > 0 ? totalHarvested * (standardCount / (filteredMilk.length || 1)) : 0) * 165).toLocaleString()}`],
      ["Rejected / Withheld", `${rejectedCount > 0 ? (totalHarvested * (rejectedCount / (filteredMilk.length || 1))).toFixed(0) : 0} L`, filteredMilk.length > 0 ? `${((rejectedCount / filteredMilk.length) * 100).toFixed(1)}%` : "0%", "Rs 0"]
    ];
    const summaryCards = [
      { label: "Total Milk Harvested", value: `${totalHarvested.toLocaleString()} L` },
      { label: "Gross Milk Revenue", value: `Rs ${grossRevenue.toLocaleString()}` },
      { label: "Avg Yield / Record", value: `${avgPerCowPerDay} L` },
      { label: "Avg Fat / SNF", value: `${avgFat}% / ${avgSnf}%` },
    ];
    generateReportPdf({
      reportTitle: "Milk Production & Quality Audit Report",
      dateRangeLabel: periodLabel,
      summaryCards,
      headers,
      rows,
      filename: `milk_production_${startDate}_${endDate}`
    });
    showToast("Milk report exported to PDF successfully!", "success");
  };

  const handleExportExcel = () => {
    const headers = ["Quality Grade", "Yield Records", "Share (%)"];
    const rows = [
      ["Premium Quality", premiumCount, filteredMilk.length > 0 ? `${((premiumCount / filteredMilk.length) * 100).toFixed(1)}%` : "0%"],
      ["Standard Grade", standardCount, filteredMilk.length > 0 ? `${((standardCount / filteredMilk.length) * 100).toFixed(1)}%` : "0%"],
      ["Rejected / Withheld", rejectedCount, filteredMilk.length > 0 ? `${((rejectedCount / filteredMilk.length) * 100).toFixed(1)}%` : "0%"]
    ];
    const summaryCards = [
      { label: "Total Milk Harvested", value: `${totalHarvested.toLocaleString()} L` },
      { label: "Gross Milk Revenue", value: `Rs ${grossRevenue.toLocaleString()}` },
      { label: "Avg Yield / Record", value: `${avgPerCowPerDay} L` },
      { label: "Avg Fat / SNF", value: `${avgFat}% / ${avgSnf}%` },
    ];
    exportToExcel(`milk_production_${startDate}_${endDate}`, "Milk Production Report", summaryCards, headers, rows);
    showToast("Milk report exported to Excel successfully!", "success");
  };

  const handleExportCsv = () => {
    const headers = ["Quality Grade", "Yield Records", "Share (%)"];
    const rows = [
      ["Premium Quality", premiumCount, filteredMilk.length > 0 ? `${((premiumCount / filteredMilk.length) * 100).toFixed(1)}%` : "0%"],
      ["Standard Grade", standardCount, filteredMilk.length > 0 ? `${((standardCount / filteredMilk.length) * 100).toFixed(1)}%` : "0%"],
      ["Rejected / Withheld", rejectedCount, filteredMilk.length > 0 ? `${((rejectedCount / filteredMilk.length) * 100).toFixed(1)}%` : "0%"]
    ];
    exportToCsv(`milk_production_${startDate}_${endDate}`, headers, rows);
    showToast("Milk report exported to CSV successfully!", "success");
  };

  return (
    <div className="content" id="report-page-milk-production" style={{ maxWidth: "1400px", margin: "0 auto" }}>
      <ReportHeader
        title="Milk Production & Quality Audit Report"
        subtitle="Live daily collection yields, morning vs evening sessions, composition benchmarks, and cow production records"
        icon={Droplets}
        iconColor="#2563eb"
        iconBg="#eff6ff"
        dateRange={dateRange}
        startDate={startDate}
        endDate={endDate}
        onSetPreset={handleSetPreset}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onRefresh={fetchLiveMilkData}
        onPrint={() => window.print()}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
        onExportCsv={handleExportCsv}
        loading={loading}
      />

      {loading ? (
        <div className="card" style={{ padding: "60px", textAlign: "center", color: "#64748b" }}>
          <RefreshCw size={24} className="spin-animate" style={{ margin: "0 auto 12px", color: "#2563eb" }} />
          <div>Synchronizing live milk production records from database...</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {/* KPI Cards */}
          <div className="stats-grid" id="milk-report-kpis">
            <ReportKpiCard
              id="kpi-total-milk"
              label="Total Milk Harvested"
              value={`${totalHarvested.toLocaleString()} L`}
              sub={`Morning: ${morningTotal.toLocaleString()} L · Evening: ${eveningTotal.toLocaleString()} L`}
              icon={<Droplets size={18} />}
              iconColor="#2563eb"
              iconBg="#eff6ff"
              valueColor="#1d4ed8"
              badge="Volume"
              badgeBg="#eff6ff"
              badgeColor="#2563eb"
            />
            <ReportKpiCard
              id="kpi-gross-revenue"
              label="Gross Milk Revenue"
              value={`Rs ${grossRevenue.toLocaleString()}`}
              sub="@ Rs 165 / Liter Farm Gate Price"
              icon={<CircleDollarSign size={18} />}
              iconColor="#16a34a"
              iconBg="#f0fdf4"
              valueColor="#15803d"
              badge="Revenue"
              badgeBg="#f0fdf4"
              badgeColor="#16a34a"
            />
            <ReportKpiCard
              id="kpi-avg-yield"
              label="Avg Yield Per Cow / Day"
              value={`${avgPerCowPerDay} L`}
              sub={`${lactatingCount} active milking cows`}
              icon={<Activity size={18} />}
              iconColor="#8b5cf6"
              iconBg="#f5f3ff"
              valueColor="#7c3aed"
              badge="Productivity"
              badgeBg="#f5f3ff"
              badgeColor="#7c3aed"
            />
            <ReportKpiCard
              id="kpi-milk-quality"
              label="Milk Composition"
              value={`${avgFat}% Fat · ${avgSnf}% SNF`}
              sub="Standard quality baseline"
              icon={<Award size={18} />}
              iconColor="#d97706"
              iconBg="#fffbeb"
              valueColor="#b45309"
              badge="Quality"
              badgeBg="#fffbeb"
              badgeColor="#d97706"
            />
          </div>

          {/* Interactive Charts */}
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "16px" }}>
            <div className="card">
              <div className="section-head">
                <h3>Daily Milk Harvest Trend (Liters)</h3>
                <span className="trend">Morning vs Evening vs Total</span>
              </div>
              <div style={{ height: 260, width: "100%", marginTop: "10px" }}>
                {dailyTrendData.length === 0 ? (
                  <div style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: "#94a3b8" }}>
                    No milking records found for selected period.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={dailyTrendData}>
                      <defs>
                        <linearGradient id="totalMilkGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(value: any) => [`${value} L`, ""]} />
                      <Legend />
                      <Area type="monotone" dataKey="total" name="Total Yield (L)" stroke="#2563eb" fillOpacity={1} fill="url(#totalMilkGrad)" />
                      <Line type="monotone" dataKey="morning" name="Morning Yield (L)" stroke="#16a34a" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="evening" name="Evening Yield (L)" stroke="#d97706" strokeWidth={2} dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="card">
              <div className="section-head">
                <h3>Milk Quality Breakdown</h3>
                <span className="trend">Inspection Status</span>
              </div>
              <div style={{ height: 260, width: "100%", marginTop: "10px" }}>
                {qualityPieData.length === 0 ? (
                  <div style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: "#94a3b8" }}>
                    No records to analyze.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={qualityPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value">
                        {qualityPieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any) => [`${val} records`, ""]} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
