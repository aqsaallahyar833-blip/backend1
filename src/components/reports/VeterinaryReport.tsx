import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  HeartPulse,
  RefreshCw,
  AlertTriangle,
  AlertCircle,
  ShieldAlert,
  Syringe,
  CircleDollarSign
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend
} from "recharts";
import { HealthRecord, VaccinationSchedule } from "../../types";
import { getHealthRecords, getVaccinations } from "../../api";
import { useToast } from "../Toast";
import { ReportHeader, DatePreset } from "./ReportHeader";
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

export function VeterinaryReport() {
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

  const [healthRecords, setHealthRecords] = useState<HealthRecord[]>([]);
  const [vaccinations, setVaccinations] = useState<VaccinationSchedule[]>([]);
  const { showToast } = useToast();

  const fetchLiveHealthData = useCallback(async () => {
    setLoading(true);
    try {
      const [healthRes, vacRes] = await Promise.allSettled([
        getHealthRecords(),
        getVaccinations()
      ]);

      if (healthRes.status === "fulfilled" && Array.isArray(healthRes.value)) {
        setHealthRecords(healthRes.value);
      }
      if (vacRes.status === "fulfilled" && Array.isArray(vacRes.value)) {
        setVaccinations(vacRes.value);
      }
    } catch (err: any) {
      showToast(`Failed to load veterinary health records: ${err.message}`, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchLiveHealthData();
  }, [fetchLiveHealthData]);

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

  const filteredHealth = useMemo(() => {
    return healthRecords.filter((h) => h.date >= startDate && h.date <= endDate);
  }, [healthRecords, startDate, endDate]);

  const totalCases = filteredHealth.length;
  const inTreatment = filteredHealth.filter((h) => h.status === "In Treatment" || h.status === "Sick").length;
  const withdrawalHolds = filteredHealth.filter((h) => (h.withdrawalDays || 0) > 0).length;
  const totalVetSpend = filteredHealth.reduce((s, h) => s + (Number(h.cost) || 0), 0);

  // Disease category chart
  const diseaseMap: Record<string, number> = {};
  filteredHealth.forEach((h) => {
    const diag = h.diagnosis || h.problem || "General Health Issue";
    diseaseMap[diag] = (diseaseMap[diag] || 0) + 1;
  });

  const diseasePieData = Object.entries(diseaseMap).map(([name, value], idx) => ({
    name,
    value,
    color: CHART_COLORS[idx % CHART_COLORS.length],
  }));

  const handleExportPdf = () => {
    const periodLabel = `${startDate} to ${endDate}`;
    const headers = ["Diagnosis / Condition", "Reported Cases", "Share (%)"];
    const rows = Object.entries(diseaseMap).map(([name, count]) => [
      name,
      `${count} cases`,
      totalCases > 0 ? `${((count / totalCases) * 100).toFixed(1)}%` : "0%"
    ]);
    const summaryCards = [
      { label: "Total Medical Cases", value: `${totalCases} Cases` },
      { label: "Active in Treatment", value: `${inTreatment} Sick` },
      { label: "Withdrawal Holds", value: `${withdrawalHolds} Cows` },
      { label: "Total Vet Spend", value: `Rs ${totalVetSpend.toLocaleString()}` },
    ];
    generateReportPdf({
      reportTitle: "Veterinary Health & Clinical Care Report",
      dateRangeLabel: periodLabel,
      summaryCards,
      headers,
      rows: rows.length > 0 ? rows : [["No clinical cases", "0 cases", "0%"]],
      filename: `veterinary_health_${startDate}_${endDate}`
    });
    showToast("Veterinary report exported to PDF successfully!", "success");
  };

  const handleExportExcel = () => {
    const headers = ["Diagnosis / Condition", "Reported Cases", "Share (%)"];
    const rows = Object.entries(diseaseMap).map(([name, count]) => [
      name,
      count,
      totalCases > 0 ? `${((count / totalCases) * 100).toFixed(1)}%` : "0%"
    ]);
    const summaryCards = [
      { label: "Total Medical Cases", value: `${totalCases} Cases` },
      { label: "Active in Treatment", value: `${inTreatment} Sick` },
      { label: "Withdrawal Holds", value: `${withdrawalHolds} Cows` },
      { label: "Total Vet Spend", value: `Rs ${totalVetSpend.toLocaleString()}` },
    ];
    exportToExcel(`veterinary_health_${startDate}_${endDate}`, "Veterinary Health Report", summaryCards, headers, rows);
    showToast("Veterinary report exported to Excel successfully!", "success");
  };

  const handleExportCsv = () => {
    const headers = ["Diagnosis / Condition", "Reported Cases", "Share (%)"];
    const rows = Object.entries(diseaseMap).map(([name, count]) => [
      name,
      count,
      totalCases > 0 ? `${((count / totalCases) * 100).toFixed(1)}%` : "0%"
    ]);
    exportToCsv(`veterinary_health_${startDate}_${endDate}`, headers, rows);
    showToast("Veterinary report exported to CSV successfully!", "success");
  };

  return (
    <div className="content" id="report-page-veterinary" style={{ maxWidth: "1400px", margin: "0 auto" }}>
      <ReportHeader
        title="Veterinary Health & Clinical Care Report"
        subtitle="Medical treatments, clinical diagnoses, milk withdrawal compliance holds, and vaccination programs"
        icon={HeartPulse}
        iconColor="#dc2626"
        iconBg="#fef2f2"
        dateRange={dateRange}
        startDate={startDate}
        endDate={endDate}
        onSetPreset={handleSetPreset}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onRefresh={fetchLiveHealthData}
        onPrint={() => window.print()}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
        onExportCsv={handleExportCsv}
        loading={loading}
      />

      {loading ? (
        <div className="card" style={{ padding: "60px", textAlign: "center", color: "#64748b" }}>
          <RefreshCw size={24} className="spin-animate" style={{ margin: "0 auto 12px", color: "#dc2626" }} />
          <div>Synchronizing veterinary health and medication records...</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {/* KPI Cards */}
          <div className="stats-grid" id="veterinary-report-kpis">
            <ReportKpiCard
              id="kpi-total-cases"
              label="Total Medical Cases"
              value={`${totalCases} Cases`}
              sub="Logged clinical treatments"
              icon={<HeartPulse size={18} />}
              iconColor="#2563eb"
              iconBg="#eff6ff"
              valueColor="#1d4ed8"
              badge="Treatments"
              badgeBg="#eff6ff"
              badgeColor="#2563eb"
            />
            <ReportKpiCard
              id="kpi-active-treatment"
              label="Active in Treatment"
              value={`${inTreatment} Sick`}
              sub="Currently under medication"
              icon={<AlertCircle size={18} />}
              iconColor="#dc2626"
              iconBg="#fef2f2"
              valueColor="#b91c1c"
              badge="Active Care"
              badgeBg="#fef2f2"
              badgeColor="#dc2626"
            />
            <ReportKpiCard
              id="kpi-withdrawal-holds"
              label="Milk Withdrawal Safety Holds"
              value={`${withdrawalHolds} Cows`}
              sub="Antibiotic safety withholding hold"
              icon={<ShieldAlert size={18} />}
              iconColor="#d97706"
              iconBg="#fffbeb"
              valueColor="#b45309"
              badge="Bio-Safety"
              badgeBg="#fffbeb"
              badgeColor="#d97706"
            />
            <ReportKpiCard
              id="kpi-vet-spend"
              label="Total Veterinary Spend"
              value={`Rs ${totalVetSpend.toLocaleString()}`}
              sub="Medicines, vet visits & clinic supplies"
              icon={<CircleDollarSign size={18} />}
              iconColor="#8b5cf6"
              iconBg="#f5f3ff"
              valueColor="#7c3aed"
              badge="Expenses"
              badgeBg="#f5f3ff"
              badgeColor="#7c3aed"
            />
          </div>

          {/* Charts & Vaccination Schedule */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <div className="card">
              <div className="section-head">
                <h3>Disease & Condition Frequency</h3>
                <span className="trend">Clinical Diagnoses</span>
              </div>
              <div style={{ height: 260, width: "100%", marginTop: "10px" }}>
                {diseasePieData.length === 0 ? (
                  <div style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: "#94a3b8" }}>
                    No diagnosis records in this period.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={diseasePieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value">
                        {diseasePieData.map((entry, index) => (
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
                <h3>Vaccination Programs Schedule</h3>
                <span className="trend">Herd Immunity</span>
              </div>
              <div style={{ padding: "10px 0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f1f5f9" }}>
                  <span style={{ color: "#64748b" }}>Total Vaccination Programs</span>
                  <b>{vaccinations.length} Schedules</b>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f1f5f9" }}>
                  <span style={{ color: "#64748b" }}>Completed Programs</span>
                  <b style={{ color: "#16a34a" }}>{vaccinations.filter((v) => v.status === "Completed").length} Done</b>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0" }}>
                  <span style={{ color: "#64748b" }}>Scheduled / Pending</span>
                  <b style={{ color: "#d97706" }}>{vaccinations.filter((v) => v.status !== "Completed").length} Scheduled</b>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
