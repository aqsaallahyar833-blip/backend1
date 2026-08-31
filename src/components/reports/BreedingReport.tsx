import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Egg,
  RefreshCw,
  Sparkles,
  Award,
  CheckCircle2,
  Clock,
  RotateCcw
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend
} from "recharts";
import { BreedingEvent, CalvingRecord } from "../../types";
import { getBreedingEvents, getCalvingRecords } from "../../api";
import { useToast } from "../Toast";
import { ReportHeader, DatePreset } from "./ReportHeader";
import { ReportKpiCard } from "./ReportKpiCard";
import { exportToCsv, exportToExcel } from "../../utils/exportCsv";
import { generateReportPdf } from "../../utils/reportExportPdf";

export function BreedingReport() {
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

  const [breedingEvents, setBreedingEvents] = useState<BreedingEvent[]>([]);
  const [calvingRecords, setCalvingRecords] = useState<CalvingRecord[]>([]);
  const { showToast } = useToast();

  const fetchLiveBreedingData = useCallback(async () => {
    setLoading(true);
    try {
      const [breedRes, calvRes] = await Promise.allSettled([
        getBreedingEvents(),
        getCalvingRecords()
      ]);

      if (breedRes.status === "fulfilled" && Array.isArray(breedRes.value)) {
        setBreedingEvents(breedRes.value);
      }
      if (calvRes.status === "fulfilled" && Array.isArray(calvRes.value)) {
        setCalvingRecords(calvRes.value);
      }
    } catch (err: any) {
      showToast(`Failed to load breeding records: ${err.message}`, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchLiveBreedingData();
  }, [fetchLiveBreedingData]);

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

  const filteredBreeding = useMemo(() => {
    return breedingEvents.filter(
      (b) =>
        (b.aiDate && b.aiDate >= startDate && b.aiDate <= endDate) ||
        (b.heatDate && b.heatDate >= startDate && b.heatDate <= endDate) ||
        (b.pdDate && b.pdDate >= startDate && b.pdDate <= endDate)
    );
  }, [breedingEvents, startDate, endDate]);

  const filteredCalvings = useMemo(() => {
    return calvingRecords.filter(
      (c) =>
        (c.actualDate && c.actualDate >= startDate && c.actualDate <= endDate) ||
        (c.expectedDate && c.expectedDate >= startDate && c.expectedDate <= endDate)
    );
  }, [calvingRecords, startDate, endDate]);

  const totalAi = filteredBreeding.filter((b) => Boolean(b.aiDate)).length;
  const positive = filteredBreeding.filter((b) => b.result === "Positive").length;
  const pending = filteredBreeding.filter((b) => b.result === "Pending").length;
  const negative = filteredBreeding.filter((b) => b.result === "Negative" || b.result === "Suspicious").length;
  const conceptionRate = totalAi > 0 ? ((positive / totalAi) * 100).toFixed(1) : "0.0";
  const repeats = filteredBreeding.filter((b) => (b.servicesCount || 1) > 1).length;

  const aiPieData = [
    { name: "Confirmed Pregnant", value: positive, color: "#16a34a" },
    { name: "Pending Diagnosis", value: pending, color: "#d97706" },
    { name: "Negative / Open", value: negative, color: "#dc2626" },
  ].filter((d) => d.value > 0);

  const handleExportPdf = () => {
    const periodLabel = `${startDate} to ${endDate}`;
    const headers = ["AI Diagnosis Outcome", "Services Count", "Success Share (%)"];
    const rows = [
      ["Confirmed Pregnant", `${positive} Inseminations`, totalAi > 0 ? `${((positive / totalAi) * 100).toFixed(1)}%` : "0%"],
      ["Pending PD Diagnosis", `${pending} Inseminations`, totalAi > 0 ? `${((pending / totalAi) * 100).toFixed(1)}%` : "0%"],
      ["Negative / Open Cycle", `${negative} Inseminations`, totalAi > 0 ? `${((negative / totalAi) * 100).toFixed(1)}%` : "0%"],
      ["Calvings Delivered", `${filteredCalvings.length} Births`, "—"]
    ];
    const summaryCards = [
      { label: "Total AI Services", value: totalAi },
      { label: "Confirmed Pregnant", value: positive },
      { label: "Conception Rate", value: `${conceptionRate}%` },
      { label: "Calvings Recorded", value: `${filteredCalvings.length} Births` },
    ];
    generateReportPdf({
      reportTitle: "Breeding & Artificial Insemination Performance Report",
      dateRangeLabel: periodLabel,
      summaryCards,
      headers,
      rows,
      filename: `breeding_ai_${startDate}_${endDate}`
    });
    showToast("Breeding report exported to PDF successfully!", "success");
  };

  const handleExportExcel = () => {
    const headers = ["AI Diagnosis Outcome", "Services Count", "Success Share (%)"];
    const rows = [
      ["Confirmed Pregnant", positive, totalAi > 0 ? `${((positive / totalAi) * 100).toFixed(1)}%` : "0%"],
      ["Pending PD Diagnosis", pending, totalAi > 0 ? `${((pending / totalAi) * 100).toFixed(1)}%` : "0%"],
      ["Negative / Open Cycle", negative, totalAi > 0 ? `${((negative / totalAi) * 100).toFixed(1)}%` : "0%"],
      ["Calvings Delivered", filteredCalvings.length, "—"]
    ];
    const summaryCards = [
      { label: "Total AI Services", value: totalAi },
      { label: "Confirmed Pregnant", value: positive },
      { label: "Conception Rate", value: `${conceptionRate}%` },
      { label: "Calvings Recorded", value: `${filteredCalvings.length} Births` },
    ];
    exportToExcel(`breeding_ai_${startDate}_${endDate}`, "Breeding & AI Performance", summaryCards, headers, rows);
    showToast("Breeding report exported to Excel successfully!", "success");
  };

  const handleExportCsv = () => {
    const headers = ["AI Diagnosis Outcome", "Services Count", "Success Share (%)"];
    const rows = [
      ["Confirmed Pregnant", positive, totalAi > 0 ? `${((positive / totalAi) * 100).toFixed(1)}%` : "0%"],
      ["Pending PD Diagnosis", pending, totalAi > 0 ? `${((pending / totalAi) * 100).toFixed(1)}%` : "0%"],
      ["Negative / Open Cycle", negative, totalAi > 0 ? `${((negative / totalAi) * 100).toFixed(1)}%` : "0%"],
      ["Calvings Delivered", filteredCalvings.length, "—"]
    ];
    exportToCsv(`breeding_ai_${startDate}_${endDate}`, headers, rows);
    showToast("Breeding report exported to CSV successfully!", "success");
  };

  return (
    <div className="content" id="report-page-breeding" style={{ maxWidth: "1400px", margin: "0 auto" }}>
      <ReportHeader
        title="Breeding & AI Performance Report"
        subtitle="Artificial insemination success rates, pregnancy diagnosis outcomes, heat tracking, and calf deliveries"
        icon={Egg}
        iconColor="#d97706"
        iconBg="#fffbeb"
        dateRange={dateRange}
        startDate={startDate}
        endDate={endDate}
        onSetPreset={handleSetPreset}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onRefresh={fetchLiveBreedingData}
        onPrint={() => window.print()}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
        onExportCsv={handleExportCsv}
        loading={loading}
      />

      {loading ? (
        <div className="card" style={{ padding: "60px", textAlign: "center", color: "#64748b" }}>
          <RefreshCw size={24} className="spin-animate" style={{ margin: "0 auto 12px", color: "#d97706" }} />
          <div>Loading reproductive and AI datasets from database...</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {/* KPI Cards */}
          <div className="stats-grid" id="breeding-report-kpis">
            <ReportKpiCard
              id="kpi-total-ai"
              label="Total Inseminations (AI)"
              value={`${totalAi} Services`}
              sub="Recorded in selected period"
              icon={<Egg size={18} />}
              iconColor="#2563eb"
              iconBg="#eff6ff"
              valueColor="#1d4ed8"
              badge="Services"
              badgeBg="#eff6ff"
              badgeColor="#2563eb"
            />
            <ReportKpiCard
              id="kpi-conception-rate"
              label="AI Conception Rate"
              value={`${conceptionRate}%`}
              sub={`${positive} successful confirmed pregnancies`}
              icon={<CheckCircle2 size={18} />}
              iconColor="#16a34a"
              iconBg="#f0fdf4"
              valueColor="#15803d"
              badge="Success"
              badgeBg="#f0fdf4"
              badgeColor="#16a34a"
            />
            <ReportKpiCard
              id="kpi-pending-pd"
              label="Pending Pregnancy Checks"
              value={`${pending} Checks`}
              sub="Awaiting veterinary PD confirmation"
              icon={<Clock size={18} />}
              iconColor="#d97706"
              iconBg="#fffbeb"
              valueColor="#b45309"
              badge="Due for PD"
              badgeBg="#fffbeb"
              badgeColor="#d97706"
            />
            <ReportKpiCard
              id="kpi-repeat-breeders"
              label="Repeat Breeders"
              value={`${repeats} Cows`}
              sub="> 1 AI service required for conception"
              icon={<RotateCcw size={18} />}
              iconColor="#8b5cf6"
              iconBg="#f5f3ff"
              valueColor="#7c3aed"
              badge="Repeats"
              badgeBg="#f5f3ff"
              badgeColor="#7c3aed"
            />
          </div>

          {/* Charts & Delivery breakdown */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <div className="card">
              <div className="section-head">
                <h3>Pregnancy Diagnosis Outcomes</h3>
                <span className="trend">AI Success</span>
              </div>
              <div style={{ height: 260, width: "100%", marginTop: "10px" }}>
                {aiPieData.length === 0 ? (
                  <div style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: "#94a3b8" }}>
                    No pregnancy diagnosis results in this period.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={aiPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value">
                        {aiPieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any) => [`${val} cases`, ""]} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="card">
              <div className="section-head">
                <h3>Calving & Delivery Statistics</h3>
                <span className="trend">Herd Additions</span>
              </div>
              <div style={{ padding: "20px 0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f1f5f9" }}>
                  <span style={{ color: "#64748b" }}>Total Calvings Recorded</span>
                  <b>{filteredCalvings.length} Births</b>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f1f5f9" }}>
                  <span style={{ color: "#64748b" }}>Female Calves</span>
                  <b style={{ color: "#16a34a" }}>{filteredCalvings.filter((c) => c.calfSex === "Female").length} Heifer Calves</b>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f1f5f9" }}>
                  <span style={{ color: "#64748b" }}>Male Calves</span>
                  <b style={{ color: "#2563eb" }}>{filteredCalvings.filter((c) => c.calfSex === "Male").length} Bull Calves</b>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0" }}>
                  <span style={{ color: "#64748b" }}>Unassisted Normal Deliveries</span>
                  <b>{filteredCalvings.filter((c) => c.difficulty === "Normal").length} Deliveries</b>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
