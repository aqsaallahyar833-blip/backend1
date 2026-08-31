import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  CircleDollarSign,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Percent,
  ArrowUpRight,
  ArrowDownLeft,
  Wallet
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
import { FinancialTransaction } from "../../types";
import { getFinance } from "../../api";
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

export function ProfitLossReport() {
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

  const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
  const { showToast } = useToast();

  const fetchLiveFinance = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getFinance();
      if (Array.isArray(data)) {
        setTransactions(data);
      }
    } catch (err: any) {
      showToast(`Failed to load financial records: ${err.message}`, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchLiveFinance();
  }, [fetchLiveFinance]);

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

  const filteredFinance = useMemo(() => {
    return transactions.filter((t) => t.date >= startDate && t.date <= endDate);
  }, [transactions, startDate, endDate]);

  const totalIncome = filteredFinance.filter((t) => t.type === "Income").reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const totalExpenses = filteredFinance.filter((t) => t.type === "Expense").reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const netProfit = totalIncome - totalExpenses;
  const marginPct = totalIncome > 0 ? ((netProfit / totalIncome) * 100).toFixed(1) : "0.0";

  // Income breakdown by category
  const incomeCatMap: Record<string, number> = {};
  filteredFinance
    .filter((t) => t.type === "Income")
    .forEach((t) => {
      const cat = t.category || "General Income";
      incomeCatMap[cat] = (incomeCatMap[cat] || 0) + Number(t.amount || 0);
    });

  // Expense breakdown by category
  const expenseCatMap: Record<string, number> = {};
  filteredFinance
    .filter((t) => t.type === "Expense")
    .forEach((t) => {
      const cat = t.category || "General Expense";
      expenseCatMap[cat] = (expenseCatMap[cat] || 0) + Number(t.amount || 0);
    });

  const expensePieData = Object.entries(expenseCatMap).map(([name, value], idx) => ({
    name,
    value,
    color: CHART_COLORS[idx % CHART_COLORS.length],
  }));

  // Monthly Cash Flow Chart
  const monthlyFlowMap: Record<string, { month: string; income: number; expense: number; profit: number }> = {};
  filteredFinance.forEach((t) => {
    const monthKey = t.date.substring(0, 7);
    if (!monthlyFlowMap[monthKey]) {
      monthlyFlowMap[monthKey] = { month: monthKey, income: 0, expense: 0, profit: 0 };
    }
    if (t.type === "Income") {
      monthlyFlowMap[monthKey].income += Number(t.amount || 0);
    } else {
      monthlyFlowMap[monthKey].expense += Number(t.amount || 0);
    }
    monthlyFlowMap[monthKey].profit = monthlyFlowMap[monthKey].income - monthlyFlowMap[monthKey].expense;
  });

  const monthlyFlowData = Object.values(monthlyFlowMap).sort((a, b) => a.month.localeCompare(b.month));

  const handleExportPdf = () => {
    const periodLabel = `${startDate} to ${endDate}`;
    const headers = ["Flow Type", "Category Name", "Total Amount (Rs)", "Share (%)"];
    const rows = [
      ...Object.entries(incomeCatMap).map(([cat, amt]) => [
        "Income",
        cat,
        `Rs ${amt.toLocaleString()}`,
        totalIncome > 0 ? `${((amt / totalIncome) * 100).toFixed(1)}%` : "0%"
      ]),
      ...Object.entries(expenseCatMap).map(([cat, amt]) => [
        "Expense",
        cat,
        `Rs ${amt.toLocaleString()}`,
        totalExpenses > 0 ? `${((amt / totalExpenses) * 100).toFixed(1)}%` : "0%"
      ])
    ];
    const summaryCards = [
      { label: "Total Farm Income", value: `Rs ${totalIncome.toLocaleString()}` },
      { label: "Total Operating Expenses", value: `Rs ${totalExpenses.toLocaleString()}` },
      { label: "Net Operating Profit", value: `Rs ${netProfit.toLocaleString()}` },
      { label: "Operating Margin", value: `${marginPct}%` },
    ];
    generateReportPdf({
      reportTitle: "Financial Profit & Loss (P&L) Statement",
      dateRangeLabel: periodLabel,
      summaryCards,
      headers,
      rows: rows.length > 0 ? rows : [["—", "No transactions for period", "Rs 0", "0%"]],
      filename: `financial_pnl_${startDate}_${endDate}`
    });
    showToast("P&L report exported to PDF successfully!", "success");
  };

  const handleExportExcel = () => {
    const headers = ["Flow Type", "Category Name", "Total Amount (Rs)", "Share (%)"];
    const rows = [
      ...Object.entries(incomeCatMap).map(([cat, amt]) => [
        "Income",
        cat,
        amt.toLocaleString(),
        totalIncome > 0 ? `${((amt / totalIncome) * 100).toFixed(1)}%` : "0%"
      ]),
      ...Object.entries(expenseCatMap).map(([cat, amt]) => [
        "Expense",
        cat,
        amt.toLocaleString(),
        totalExpenses > 0 ? `${((amt / totalExpenses) * 100).toFixed(1)}%` : "0%"
      ])
    ];
    const summaryCards = [
      { label: "Total Farm Income", value: `Rs ${totalIncome.toLocaleString()}` },
      { label: "Total Operating Expenses", value: `Rs ${totalExpenses.toLocaleString()}` },
      { label: "Net Operating Profit", value: `Rs ${netProfit.toLocaleString()}` },
      { label: "Operating Margin", value: `${marginPct}%` },
    ];
    exportToExcel(`financial_pnl_${startDate}_${endDate}`, "Profit and Loss Statement", summaryCards, headers, rows);
    showToast("P&L report exported to Excel successfully!", "success");
  };

  const handleExportCsv = () => {
    const headers = ["Flow Type", "Category Name", "Total Amount (Rs)", "Share (%)"];
    const rows = [
      ...Object.entries(incomeCatMap).map(([cat, amt]) => [
        "Income",
        cat,
        amt,
        totalIncome > 0 ? `${((amt / totalIncome) * 100).toFixed(1)}%` : "0%"
      ]),
      ...Object.entries(expenseCatMap).map(([cat, amt]) => [
        "Expense",
        cat,
        amt,
        totalExpenses > 0 ? `${((amt / totalExpenses) * 100).toFixed(1)}%` : "0%"
      ])
    ];
    exportToCsv(`financial_pnl_${startDate}_${endDate}`, headers, rows);
    showToast("P&L report exported to CSV successfully!", "success");
  };

  return (
    <div className="content" id="report-page-profit-loss" style={{ maxWidth: "1400px", margin: "0 auto" }}>
      <ReportHeader
        title="Financial Profit & Loss (P&L) Statement"
        subtitle="Farm revenue streams, operating costs, category cost allocation, and net cashflow balance"
        icon={CircleDollarSign}
        iconColor="#16a34a"
        iconBg="#f0fdf4"
        dateRange={dateRange}
        startDate={startDate}
        endDate={endDate}
        onSetPreset={handleSetPreset}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onRefresh={fetchLiveFinance}
        onPrint={() => window.print()}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
        onExportCsv={handleExportCsv}
        loading={loading}
      />

      {loading ? (
        <div className="card" style={{ padding: "60px", textAlign: "center", color: "#64748b" }}>
          <RefreshCw size={24} className="spin-animate" style={{ margin: "0 auto 12px", color: "#16a34a" }} />
          <div>Compiling live profit & loss calculations from database...</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {/* KPI Cards */}
          <div className="stats-grid" id="profit-loss-report-kpis">
            <ReportKpiCard
              id="kpi-total-income"
              label="Total Farm Income"
              value={`Rs ${totalIncome.toLocaleString()}`}
              sub="Milk sales, livestock & commodities"
              icon={<ArrowUpRight size={18} />}
              iconColor="#16a34a"
              iconBg="#f0fdf4"
              valueColor="#15803d"
              badge="Revenue"
              badgeBg="#f0fdf4"
              badgeColor="#16a34a"
            />
            <ReportKpiCard
              id="kpi-total-expenses"
              label="Total Operating Expenses"
              value={`Rs ${totalExpenses.toLocaleString()}`}
              sub="Feed, veterinary, labor & overheads"
              icon={<ArrowDownLeft size={18} />}
              iconColor="#dc2626"
              iconBg="#fef2f2"
              valueColor="#b91c1c"
              badge="Outflow"
              badgeBg="#fef2f2"
              badgeColor="#dc2626"
            />
            <ReportKpiCard
              id="kpi-net-profit"
              label="Net Operating Profit"
              value={`Rs ${netProfit.toLocaleString()}`}
              sub={netProfit >= 0 ? "Positive operating net return" : "Net operating cash deficit"}
              icon={<CircleDollarSign size={18} />}
              iconColor={netProfit >= 0 ? "#2563eb" : "#dc2626"}
              iconBg={netProfit >= 0 ? "#eff6ff" : "#fef2f2"}
              valueColor={netProfit >= 0 ? "#1d4ed8" : "#b91c1c"}
              badge={netProfit >= 0 ? "Profit" : "Loss"}
              badgeBg={netProfit >= 0 ? "#eff6ff" : "#fef2f2"}
              badgeColor={netProfit >= 0 ? "#2563eb" : "#dc2626"}
            />
            <ReportKpiCard
              id="kpi-operating-margin"
              label="Operating Profit Margin"
              value={`${marginPct}%`}
              sub="Net revenue cash efficiency"
              icon={<Percent size={18} />}
              iconColor={Number(marginPct) >= 0 ? "#16a34a" : "#dc2626"}
              iconBg={Number(marginPct) >= 0 ? "#f0fdf4" : "#fef2f2"}
              valueColor={Number(marginPct) >= 0 ? "#15803d" : "#b91c1c"}
              badge="Margin"
              badgeBg={Number(marginPct) >= 0 ? "#f0fdf4" : "#fef2f2"}
              badgeColor={Number(marginPct) >= 0 ? "#16a34a" : "#dc2626"}
            />
          </div>

          {/* Interactive Charts */}
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "16px" }}>
            <div className="card">
              <div className="section-head">
                <h3>Income vs Expense Monthly Cashflow</h3>
                <span className="trend">Revenue Dynamics</span>
              </div>
              <div style={{ height: 260, width: "100%", marginTop: "10px" }}>
                {monthlyFlowData.length === 0 ? (
                  <div style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: "#94a3b8" }}>
                    No financial transactions recorded for this period.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyFlowData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val: any) => [`Rs ${Number(val).toLocaleString()}`, ""]} />
                      <Legend />
                      <Bar dataKey="income" name="Income (Rs)" fill="#16a34a" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="expense" name="Expense (Rs)" fill="#dc2626" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="card">
              <div className="section-head">
                <h3>Expense Allocation Breakdown</h3>
                <span className="trend">By Category</span>
              </div>
              <div style={{ height: 260, width: "100%", marginTop: "10px" }}>
                {expensePieData.length === 0 ? (
                  <div style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: "#94a3b8" }}>
                    No expense entries.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={expensePieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value">
                        {expensePieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any) => [`Rs ${Number(val).toLocaleString()}`, ""]} />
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
