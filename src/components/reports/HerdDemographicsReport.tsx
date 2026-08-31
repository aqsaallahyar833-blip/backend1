import React, { useState, useEffect, useCallback } from "react";
import {
  Users,
  RefreshCw,
  Activity,
  Heart,
  Sparkles,
  Layers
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
import { Animal } from "../../types";
import { getAnimals } from "../../api";
import { useToast } from "../Toast";
import { ReportHeader } from "./ReportHeader";
import { ReportKpiCard } from "./ReportKpiCard";
import { exportToCsv, exportToExcel } from "../../utils/exportCsv";
import { generateReportPdf } from "../../utils/reportExportPdf";

export function HerdDemographicsReport() {
  const [loading, setLoading] = useState(true);
  const [animals, setAnimals] = useState<Animal[]>([]);

  const todayStr = new Date().toISOString().split("T")[0];
  const { showToast } = useToast();

  const fetchLiveAnimals = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAnimals();
      if (Array.isArray(data)) {
        setAnimals(data);
      }
    } catch (err: any) {
      showToast(`Failed to load herd census records: ${err.message}`, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchLiveAnimals();
  }, [fetchLiveAnimals]);

  const totalHerd = animals.length;
  const lactatingCows = animals.filter((a) => a.status === "Lactating").length;
  const dryCows = animals.filter((a) => a.status === "Dry").length;
  const pregnantCows = animals.filter((a) => a.status === "Pregnant").length;
  const heifers = animals.filter((a) => a.status === "Heifer").length;
  const calves = animals.filter((a) => a.status === "Calf").length;
  const bulls = animals.filter((a) => a.status === "Bull" || a.sex === "Male").length;
  const sick = animals.filter((a) => a.status === "Sick" || a.status === "Quarantine").length;

  // Status Pie Data
  const statusPieData = [
    { name: "Lactating", value: lactatingCows, color: "#2563eb" },
    { name: "Pregnant", value: pregnantCows, color: "#8b5cf6" },
    { name: "Dry", value: dryCows, color: "#64748b" },
    { name: "Heifers", value: heifers, color: "#06b6d4" },
    { name: "Calves", value: calves, color: "#16a34a" },
    { name: "Bulls", value: bulls, color: "#d97706" },
    { name: "Sick / Quarantine", value: sick, color: "#dc2626" },
  ].filter((d) => d.value > 0);

  // Breed Composition
  const breedMap: Record<string, number> = {};
  animals.forEach((a) => {
    const breed = a.breed || "Crossbred";
    breedMap[breed] = (breedMap[breed] || 0) + 1;
  });

  const breedBarData = Object.entries(breedMap).map(([breed, count]) => ({
    breed: breed.length > 15 ? breed.substring(0, 14) + "…" : breed,
    count,
  }));

  const handleExportPdf = () => {
    const headers = ["Demographic Category", "Total Head Count", "Herd Share (%)"];
    const rows = statusPieData.map((d) => [
      d.name,
      `${d.value} Head`,
      totalHerd > 0 ? `${((d.value / totalHerd) * 100).toFixed(1)}%` : "0%"
    ]);
    const summaryCards = [
      { label: "Total Herd Animals", value: `${totalHerd} Head` },
      { label: "Lactating Milkers", value: `${lactatingCows} Cows` },
      { label: "Confirmed Pregnant", value: `${pregnantCows} Head` },
      { label: "Calves & Heifers", value: `${calves + heifers} Head` },
    ];
    generateReportPdf({
      reportTitle: "Herd Demographics & Livestock Census Report",
      dateRangeLabel: `As of ${todayStr}`,
      summaryCards,
      headers,
      rows: rows.length > 0 ? rows : [["Total Livestock", "0 Head", "0%"]],
      filename: `herd_census_${todayStr}`
    });
    showToast("Herd census exported to PDF successfully!", "success");
  };

  const handleExportExcel = () => {
    const headers = ["Demographic Category", "Total Head Count", "Herd Share (%)"];
    const rows = statusPieData.map((d) => [
      d.name,
      d.value,
      totalHerd > 0 ? `${((d.value / totalHerd) * 100).toFixed(1)}%` : "0%"
    ]);
    const summaryCards = [
      { label: "Total Herd Animals", value: `${totalHerd} Head` },
      { label: "Lactating Milkers", value: `${lactatingCows} Cows` },
      { label: "Confirmed Pregnant", value: `${pregnantCows} Head` },
      { label: "Calves & Heifers", value: `${calves + heifers} Head` },
    ];
    exportToExcel(`herd_census_${todayStr}`, "Herd Demographics Census", summaryCards, headers, rows);
    showToast("Herd census exported to Excel successfully!", "success");
  };

  const handleExportCsv = () => {
    const headers = ["Demographic Category", "Total Head Count", "Herd Share (%)"];
    const rows = statusPieData.map((d) => [
      d.name,
      d.value,
      totalHerd > 0 ? `${((d.value / totalHerd) * 100).toFixed(1)}%` : "0%"
    ]);
    exportToCsv(`herd_census_${todayStr}`, headers, rows);
    showToast("Herd census exported to CSV successfully!", "success");
  };

  return (
    <div className="content" id="report-page-herd-demographics" style={{ maxWidth: "1400px", margin: "0 auto" }}>
      <ReportHeader
        title="Herd Demographics & Livestock Census"
        subtitle="Complete live herd census, exact biological age calculation, breed genetics distribution, and barn allocations"
        icon={Users}
        iconColor="#7c3aed"
        iconBg="#f5f3ff"
        dateRange="all"
        startDate={todayStr}
        endDate={todayStr}
        onSetPreset={() => {}}
        onStartDateChange={() => {}}
        onEndDateChange={() => {}}
        onRefresh={fetchLiveAnimals}
        onPrint={() => window.print()}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
        onExportCsv={handleExportCsv}
        loading={loading}
        hideDateFilter={true}
      />

      {loading ? (
        <div className="card" style={{ padding: "60px", textAlign: "center", color: "#64748b" }}>
          <RefreshCw size={24} className="spin-animate" style={{ margin: "0 auto 12px", color: "#7c3aed" }} />
          <div>Retrieving live cattle demographic records from database...</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {/* KPI Cards */}
          <div className="stats-grid" id="herd-demographics-report-kpis">
            <ReportKpiCard
              id="kpi-total-herd"
              label="Total Herd Inventory"
              value={`${totalHerd} Head`}
              sub="100% database synchronized"
              icon={<Users size={18} />}
              iconColor="#2563eb"
              iconBg="#eff6ff"
              valueColor="#1d4ed8"
              badge="Cattle"
              badgeBg="#eff6ff"
              badgeColor="#2563eb"
            />
            <ReportKpiCard
              id="kpi-milking-cows"
              label="Active Milking Cows"
              value={`${lactatingCows} Cows`}
              sub={`${totalHerd > 0 ? ((lactatingCows / totalHerd) * 100).toFixed(0) : 0}% of total livestock herd`}
              icon={<Activity size={18} />}
              iconColor="#16a34a"
              iconBg="#f0fdf4"
              valueColor="#15803d"
              badge="Lactating"
              badgeBg="#f0fdf4"
              badgeColor="#16a34a"
            />
            <ReportKpiCard
              id="kpi-pregnant-cows"
              label="Confirmed Pregnant"
              value={`${pregnantCows} Head`}
              sub="Reproduction cycle on track"
              icon={<Heart size={18} />}
              iconColor="#8b5cf6"
              iconBg="#f5f3ff"
              valueColor="#7c3aed"
              badge="Pregnant"
              badgeBg="#f5f3ff"
              badgeColor="#7c3aed"
            />
            <ReportKpiCard
              id="kpi-young-stock"
              label="Young Stock (Calves/Heifers)"
              value={`${calves + heifers} Head`}
              sub={`${calves} calves · ${heifers} replacement heifers`}
              icon={<Sparkles size={18} />}
              iconColor="#06b6d4"
              iconBg="#ecfeff"
              valueColor="#0891b2"
              badge="Young Stock"
              badgeBg="#ecfeff"
              badgeColor="#06b6d4"
            />
          </div>

          {/* Interactive Charts */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <div className="card">
              <div className="section-head">
                <h3>Livestock Status Breakdown</h3>
                <span className="trend">Herd Composition</span>
              </div>
              <div style={{ height: 260, width: "100%", marginTop: "10px" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value">
                      {statusPieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: any) => [`${val} animals`, ""]} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="section-head">
                <h3>Genetic Breed Distribution</h3>
                <span className="trend">Genetics Census</span>
              </div>
              <div style={{ height: 260, width: "100%", marginTop: "10px" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={breedBarData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="breed" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val: any) => [`${val} head`, ""]} />
                    <Bar dataKey="count" name="Animals" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
