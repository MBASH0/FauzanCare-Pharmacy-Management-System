import React, { useState, useEffect } from 'react';
import { BarChart3, Download, TrendingUp, Clock, AlertTriangle, FileSpreadsheet } from 'lucide-react';
import { api } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { MetricCard } from '../../components/common/MetricCard';

export const ReportsPage: React.FC = () => {
  const { formatMoney } = useSettings();
  const [reportData, setReportData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchReports = async () => {
      setIsLoading(true);
      const res = await api.getReportsSummary();
      if (res.success && res.data) {
        setReportData(res.data);
      }
      setIsLoading(false);
    };
    fetchReports();
  }, []);

  if (isLoading || !reportData) {
    return (
      <div className="p-12 text-center text-slate-400">
        <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        <span>Compiling executive pharmacy reports...</span>
      </div>
    );
  }

  const { metrics, totalMedicines, activeBatches, expiringBatches, inventoryValuation, salesValuation, totalExpenses } = reportData;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Executive Analytics & Regulatory Reports
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Operational pharmacy intelligence, inventory valuation, and sales metrics.
          </p>
        </div>
      </div>

      {/* KPI Overview Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Inventory Valuation (Cost)"
          value={formatMoney(inventoryValuation)}
          subtitle={`${totalMedicines} Active Formularies`}
          icon={FileSpreadsheet}
          variant="primary"
        />
        <MetricCard
          title="Retail Sales Value"
          value={formatMoney(salesValuation)}
          subtitle="Estimated Realizable Value"
          icon={TrendingUp}
          variant="success"
        />
        <MetricCard
          title="Active Stock Batches"
          value={activeBatches}
          subtitle="FEFO Managed Lots"
          icon={BarChart3}
          variant="info"
        />
        <MetricCard
          title="Batches at Expiry Risk"
          value={expiringBatches.length}
          subtitle="Within 60 Days Window"
          icon={Clock}
          variant={expiringBatches.length > 0 ? 'warning' : 'neutral'}
        />
      </div>

      {/* Expiring Batches Table */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <h3 className="font-bold text-sm text-slate-900">Regulatory 60-Day Expiry Audit List</h3>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            {expiringBatches.length} batches identified
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 uppercase text-[10px] text-slate-500 font-bold border-b border-slate-200">
              <tr>
                <th className="p-3">Medicine</th>
                <th className="p-3">Batch Number</th>
                <th className="p-3">Expiry Date</th>
                <th className="p-3">Days Left</th>
                <th className="p-3">Qty Remaining</th>
                <th className="p-3 text-right">Potential Loss</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expiringBatches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-400">
                    No batches expiring within the 60-day threshold!
                  </td>
                </tr>
              ) : (
                expiringBatches.map((b: any) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="p-3 font-bold text-slate-900">{b.medicineName}</td>
                    <td className="p-3 font-mono">{b.batchNumber}</td>
                    <td className="p-3 font-semibold text-rose-700">{b.expiryDate}</td>
                    <td className="p-3 font-bold text-amber-700">{b.daysToExpiry} days</td>
                    <td className="p-3 font-bold">{b.quantityRemaining} units</td>
                    <td className="p-3 text-right font-bold text-rose-700">
                      {formatMoney(b.quantityRemaining * b.purchasePrice)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
