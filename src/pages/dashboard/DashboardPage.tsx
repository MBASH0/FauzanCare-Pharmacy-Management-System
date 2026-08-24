import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  DollarSign,
  AlertTriangle,
  Clock,
  Pill,
  ShoppingCart,
  Users,
  PackagePlus,
  ArrowUpRight,
  Sparkles,
  Calendar,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import { DashboardMetrics } from '../../types';
import { api } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { MetricCard } from '../../components/common/MetricCard';
import { Badge } from '../../components/common/Badge';
import { NavTab } from '../../components/layout/Sidebar';

interface DashboardPageProps {
  onNavigate: (tab: NavTab) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const { formatMoney } = useSettings();

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [filterRange, setFilterRange] = useState<'today' | 'week' | 'month'>('month');
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    const res = await api.getDashboardMetrics(filterRange);
    if (res.success && res.data) {
      setMetrics(res.data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchDashboardData();
  }, [filterRange]);

  if (isLoading || !metrics) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[60vh] space-y-3 text-slate-400">
        <div className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium">Aggregating live pharmacy financial & stock telemetry...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Controls / Overview & Quick Action */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Pharmacy Operations Console
            </h1>
            <Badge variant="emerald">{user?.role || 'Administrator'}</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time multi-dispensary sales, stock health, and FEFO expiry risk matrix.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-600 border border-slate-200/60">
            {(['today', 'week', 'month'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setFilterRange(r)}
                className={`px-3 py-1 rounded-lg capitalize transition-all ${
                  filterRange === r ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'hover:text-slate-900'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('pos')}
            className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-emerald-600 to-teal-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-200 hover:from-emerald-700 hover:to-teal-700 transition-all cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Launch POS</span>
          </button>
        </div>
      </div>

      {/* 4 Multi-Color KPI Cards Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Period Sales"
          value={formatMoney(metrics.totalSalesMonth)}
          subtitle={`${metrics.transactionsCountMonth} Total Orders Dispensed`}
          icon={DollarSign}
          variant="primary"
          trend={{ value: '+14.2%', isPositive: true }}
          onClick={() => onNavigate('pos')}
        />
        <MetricCard
          title="Gross Profit Margin"
          value={formatMoney(metrics.grossProfitMonth)}
          subtitle={`Net Margin: ${((metrics.grossProfitMonth / (metrics.totalSalesMonth || 1)) * 100).toFixed(1)}%`}
          icon={TrendingUp}
          variant="purple"
          trend={{ value: '+9.8%', isPositive: true }}
          onClick={() => onNavigate('finance')}
        />
        <MetricCard
          title="Formulary Stock Value"
          value={formatMoney(metrics.totalInventoryValue)}
          subtitle={`${metrics.totalMedicinesCount} Active Products in Stock`}
          icon={Pill}
          variant="info"
          onClick={() => onNavigate('medicines')}
        />
        <MetricCard
          title="FEFO Expiry Alert"
          value={metrics.expiringBatchesCount}
          subtitle="Batches expiring within 60 days"
          icon={Clock}
          variant={metrics.expiringBatchesCount > 0 ? 'warning' : 'success'}
          trend={metrics.expiringBatchesCount > 0 ? { value: `${metrics.expiringBatchesCount} Batches`, isPositive: false } : undefined}
          onClick={() => onNavigate('batches')}
        />
      </section>

      {/* Quick Access Colorful Workflow Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('pos')}
          className="flex items-center gap-3 p-3.5 rounded-2xl bg-linear-to-br from-emerald-500 to-teal-600 text-white shadow-xs hover:shadow-md hover:scale-[1.01] transition-all cursor-pointer text-left"
        >
          <div className="p-2 rounded-xl bg-white/20 backdrop-blur-xs shrink-0">
            <ShoppingCart className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-extrabold text-xs">Point of Sale</p>
            <p className="text-[10px] text-emerald-100 font-medium">Fast Checkout</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('medicines')}
          className="flex items-center gap-3 p-3.5 rounded-2xl bg-linear-to-br from-indigo-500 to-violet-600 text-white shadow-xs hover:shadow-md hover:scale-[1.01] transition-all cursor-pointer text-left"
        >
          <div className="p-2 rounded-xl bg-white/20 backdrop-blur-xs shrink-0">
            <Pill className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-extrabold text-xs">Formulary</p>
            <p className="text-[10px] text-indigo-100 font-medium">Manage SKUs</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('prescriptions')}
          className="flex items-center gap-3 p-3.5 rounded-2xl bg-linear-to-br from-rose-500 to-pink-600 text-white shadow-xs hover:shadow-md hover:scale-[1.01] transition-all cursor-pointer text-left"
        >
          <div className="p-2 rounded-xl bg-white/20 backdrop-blur-xs shrink-0">
            <PackagePlus className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-extrabold text-xs">Prescriptions</p>
            <p className="text-[10px] text-rose-100 font-medium">Verify & Dispense</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('purchasing')}
          className="flex items-center gap-3 p-3.5 rounded-2xl bg-linear-to-br from-amber-500 to-orange-600 text-white shadow-xs hover:shadow-md hover:scale-[1.01] transition-all cursor-pointer text-left"
        >
          <div className="p-2 rounded-xl bg-white/20 backdrop-blur-xs shrink-0">
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-extrabold text-xs">Restock & POs</p>
            <p className="text-[10px] text-amber-100 font-medium">Suppliers Supply</p>
          </div>
        </button>
      </div>

      {/* Main Split: Inventory & Analytics (Col 2) + Expiry & System Health (Col 1) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Live Analytics & Fast Moving Stock */}
        <div className="lg:col-span-2 space-y-6">
          {/* Revenue & Profit Velocity */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Revenue & Profit Velocity</h3>
                <p className="text-xs text-slate-500">Historical performance trajectory</p>
              </div>
              <div className="flex items-center gap-4 text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-emerald-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Revenue
                </span>
                <span className="flex items-center gap-1.5 text-teal-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-500" /> Profit
                </span>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics.salesTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#059669" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#059669" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0d9488" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#0d9488" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val: any) => [formatMoney(Number(val)), '']}
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '12px', border: 'none' }}
                  />
                  <Area type="monotone" dataKey="sales" stroke="#059669" strokeWidth={2.5} fillOpacity={1} fill="url(#colorSales)" />
                  <Area type="monotone" dataKey="profit" stroke="#0d9488" strokeWidth={2} fillOpacity={1} fill="url(#colorProfit)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Fast-Moving Formulary */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Fast-Moving Formulary Products</h3>
                <p className="text-xs text-slate-500">Highest volume prescription & OTC drugs dispensed</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('medicines')}
                className="text-xs font-bold text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200/80 transition-colors"
              >
                Full Catalog →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {metrics.topSellingMedicines.map((item, idx) => {
                const rankBadges = [
                  'bg-linear-to-br from-amber-400 to-orange-500 text-white shadow-amber-200',
                  'bg-linear-to-br from-slate-400 to-slate-600 text-white shadow-slate-200',
                  'bg-linear-to-br from-amber-600 to-amber-800 text-white shadow-amber-200',
                  'bg-linear-to-br from-indigo-500 to-purple-600 text-white shadow-indigo-200',
                  'bg-linear-to-br from-teal-500 to-emerald-600 text-white shadow-teal-200',
                  'bg-linear-to-br from-sky-500 to-blue-600 text-white shadow-sky-200',
                ];

                return (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 border border-slate-100 hover:border-emerald-200 hover:bg-white transition-all shadow-2xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold shadow-xs ${
                          rankBadges[idx % rankBadges.length]
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-slate-900 leading-tight truncate">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-slate-500 font-medium">{item.quantitySold} units dispensed</p>
                      </div>
                    </div>
                    <span className="font-extrabold text-xs text-emerald-700 shrink-0 ml-2">
                      {formatMoney(item.revenue)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Expiry Risks & System Health */}
        <div className="space-y-6">
          {/* Expiry Risk Monitor */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">Expiry Risk Horizon</h2>
              <button
                type="button"
                onClick={() => onNavigate('batches')}
                className="text-xs font-bold text-amber-700 hover:text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 transition-colors"
              >
                FEFO Batch View
              </button>
            </div>

            <div className="space-y-2.5 rounded-2xl bg-linear-to-br from-slate-50 via-white to-amber-50/30 border border-slate-200/90 p-4 shadow-xs">
              {metrics.expiringBatchesCount > 0 ? (
                <div className="flex items-center justify-between rounded-xl bg-white p-3.5 shadow-xs border border-amber-200/80 border-l-4 border-l-amber-500">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-amber-50 text-amber-600">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {metrics.expiringBatchesCount} Batches Expiring Soon
                      </div>
                      <div className="text-[10px] text-slate-500">Within next 60 days • Requires FEFO</div>
                    </div>
                  </div>
                  <Badge variant="amber">Action Req.</Badge>
                </div>
              ) : (
                <div className="text-xs font-medium text-emerald-700 text-center py-2 bg-emerald-50/60 rounded-xl border border-emerald-200/60">
                  ✓ No batches expiring within 60 days
                </div>
              )}

              {metrics.lowStockItemsCount > 0 ? (
                <div className="flex items-center justify-between rounded-xl bg-white p-3.5 shadow-xs border border-rose-200/80 border-l-4 border-l-rose-500">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-rose-50 text-rose-600">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {metrics.lowStockItemsCount} SKUs Low on Stock
                      </div>
                      <div className="text-[10px] text-slate-500">Below minimum reorder threshold</div>
                    </div>
                  </div>
                  <Badge variant="danger">Reorder</Badge>
                </div>
              ) : (
                <div className="text-xs font-medium text-slate-500 text-center py-2">
                  ✓ Inventory levels adequate
                </div>
              )}
            </div>
          </div>

          {/* System Health Card with attractive gradient */}
          <div className="rounded-2xl bg-linear-to-br from-emerald-600 via-teal-600 to-cyan-700 p-5 text-white shadow-md shadow-emerald-100">
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-extrabold text-sm">PMS Engine Health</h3>
              <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-300 animate-pulse shadow-sm shadow-white" />
            </div>
            <p className="text-[11px] text-emerald-100 font-medium">
              Audit logging active • Real-time DB sync
            </p>
            <div className="mt-4 h-2 w-full rounded-full bg-white/20 overflow-hidden">
              <div className="h-full w-[96%] rounded-full bg-linear-to-r from-emerald-200 to-white transition-all duration-500" />
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[10px] font-extrabold tracking-wider text-emerald-100 uppercase">
              <span>96% Optimal Capacity</span>
              <span>All Systems Online</span>
            </div>
          </div>

          {/* Recent Counter Transactions */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4.5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Recent POS Sales</h3>
              <button
                type="button"
                onClick={() => onNavigate('pos')}
                className="text-xs font-bold text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md"
              >
                View
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {metrics.recentTransactions.slice(0, 3).map((sale) => (
                <div key={sale.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{sale.receiptNumber}</p>
                    <p className="text-[10px] text-slate-400 font-medium">{sale.customerName || 'Walk-in'} • {sale.items.length} items</p>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-slate-900">{formatMoney(sale.totalAmount)}</p>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                      PAID
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
