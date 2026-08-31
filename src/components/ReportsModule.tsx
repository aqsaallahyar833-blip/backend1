import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { ReportsCatalog } from "./reports/ReportsCatalog";
import { MilkProductionReport } from "./reports/MilkProductionReport";
import { ProfitLossReport } from "./reports/ProfitLossReport";
import { HerdDemographicsReport } from "./reports/HerdDemographicsReport";
import { BreedingReport } from "./reports/BreedingReport";
import { VeterinaryReport } from "./reports/VeterinaryReport";
import { FeedInventoryReport } from "./reports/FeedInventoryReport";
import { MedicineInventoryReport } from "./reports/MedicineInventoryReport";

export {
  ReportsCatalog,
  MilkProductionReport,
  ProfitLossReport,
  HerdDemographicsReport,
  BreedingReport,
  VeterinaryReport,
  FeedInventoryReport,
  MedicineInventoryReport
};

export function ReportsModule({ onNavigate }: { onNavigate?: (page: string) => void }) {
  return (
    <Routes>
      <Route index element={<ReportsCatalog onNavigate={onNavigate} />} />
      <Route path="/reports" element={<ReportsCatalog onNavigate={onNavigate} />} />
      <Route path="/reports/milk-production" element={<MilkProductionReport />} />
      <Route path="/reports/profit-loss" element={<ProfitLossReport />} />
      <Route path="/reports/herd-demographics" element={<HerdDemographicsReport />} />
      <Route path="/reports/breeding" element={<BreedingReport />} />
      <Route path="/reports/veterinary" element={<VeterinaryReport />} />
      <Route path="/reports/feed-inventory" element={<FeedInventoryReport />} />
      <Route path="/reports/medicine-inventory" element={<MedicineInventoryReport />} />
      <Route path="milk-production" element={<MilkProductionReport />} />
      <Route path="profit-loss" element={<ProfitLossReport />} />
      <Route path="herd-demographics" element={<HerdDemographicsReport />} />
      <Route path="breeding" element={<BreedingReport />} />
      <Route path="veterinary" element={<VeterinaryReport />} />
      <Route path="feed-inventory" element={<FeedInventoryReport />} />
      <Route path="medicine-inventory" element={<MedicineInventoryReport />} />
      <Route path="*" element={<ReportsCatalog onNavigate={onNavigate} />} />
    </Routes>
  );
}

export default ReportsModule;
