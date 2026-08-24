import React, { useState, useEffect } from 'react';
import { DollarSign, Plus, TrendingUp, TrendingDown, PieChart as PieIcon, Calendar } from 'lucide-react';
import { Expense, DashboardMetrics } from '../../types';
import { api } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { DataTable, Column } from '../../components/common/DataTable';
import { MetricCard } from '../../components/common/MetricCard';
import { Modal } from '../../components/common/Modal';
import { expenseCategories } from '../../config/appConfig';

export const FinancePage: React.FC = () => {
  const { hasRole } = useAuth();
  const { formatMoney } = useSettings();

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // New Expense Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    category: expenseCategories[0] || 'Utilities',
    title: '',
    amount: 0,
    expenseDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'TRANSFER',
    paidTo: '',
    notes: '',
  });

  const loadData = async () => {
    setIsLoading(true);
    const [expRes, metricRes] = await Promise.all([
      api.getExpenses(),
      api.getDashboardMetrics('month'),
    ]);

    if (expRes.success && expRes.data) setExpenses(expRes.data);
    if (metricRes.success && metricRes.data) setMetrics(metricRes.data);
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.amount) return;

    const res = await api.createExpense(formData);
    if (res.success && res.data) {
      setExpenses((prev) => [res.data, ...prev]);
      setIsModalOpen(false);
      loadData(); // reload P&L
    }
  };

  const totalExpenseAmount = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netOperatingIncome = metrics ? metrics.grossProfitMonth - totalExpenseAmount : 0;

  const columns: Column<Expense>[] = [
    {
      header: 'Expense Date',
      accessor: 'expenseDate',
      sortable: true,
      render: (e) => <span className="font-mono text-xs text-slate-700">{e.expenseDate}</span>,
    },
    {
      header: 'Category',
      accessor: 'category',
      sortable: true,
      render: (e) => (
        <span className="font-bold text-xs text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
          {e.category}
        </span>
      ),
    },
    {
      header: 'Description / Payee',
      accessor: 'title',
      sortable: true,
      render: (e) => (
        <div>
          <span className="font-bold text-slate-900 text-xs">{e.title}</span>
          <span className="text-[11px] text-slate-500 block">Paid to: {e.paidTo || 'Vendor'}</span>
        </div>
      ),
    },
    {
      header: 'Amount',
      accessor: 'amount',
      sortable: true,
      render: (e) => (
        <span className="font-bold text-xs text-rose-700 font-mono">
          -{formatMoney(e.amount)}
        </span>
      ),
    },
    {
      header: 'Payment Method',
      accessor: 'paymentMethod',
      render: (e) => <span className="text-xs text-slate-600">{e.paymentMethod}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Financial Ledger & Operating Expenses
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Operational cash outflow tracking, overhead expense budgeting, and Net Profit P&L statements.
          </p>
        </div>

        {hasRole(['ADMIN', 'MANAGER']) && (
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Record Expense</span>
          </button>
        )}
      </div>

      {/* P&L Statement Banner Grid */}
      {metrics && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <MetricCard
            title="Total Revenue (Month)"
            value={formatMoney(metrics.totalSalesMonth)}
            subtitle="Gross POS & Dispensing Receipts"
            icon={TrendingUp}
            variant="primary"
          />
          <MetricCard
            title="Operating Expenses"
            value={formatMoney(totalExpenseAmount)}
            subtitle={`${expenses.length} Logged Vouchers`}
            icon={TrendingDown}
            variant="danger"
          />
          <MetricCard
            title="Net Operating Income"
            value={formatMoney(netOperatingIncome)}
            subtitle={`Net Margin: ${((netOperatingIncome / (metrics.totalSalesMonth || 1)) * 100).toFixed(1)}%`}
            icon={DollarSign}
            variant={netOperatingIncome >= 0 ? 'success' : 'danger'}
          />
        </div>
      )}

      {/* Main Expenses Table */}
      <DataTable
        data={expenses}
        columns={columns}
        searchPlaceholder="Search expenses by title, category, or payee..."
        searchKeys={['title', 'category', 'paidTo', 'notes']}
        exportFileName="pharmacy_expenses_ledger"
        isLoading={isLoading}
      />

      {/* Record Expense Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Record Operating Expense Voucher"
        maxWidth="md"
      >
        <form onSubmit={handleCreateExpense} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Expense Category *</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {expenseCategories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Expense Date *</label>
              <input
                type="date"
                required
                value={formData.expenseDate}
                onChange={(e) => setFormData({ ...formData, expenseDate: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Expense Description *</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. Generator Diesel Supply, Pharmacy Staff Lunch"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Amount Paid *</label>
              <input
                type="number"
                step="0.01"
                required
                value={formData.amount || ''}
                onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Payment Mode</label>
              <select
                value={formData.paymentMethod}
                onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="TRANSFER">Bank Transfer / EFT</option>
                <option value="CARD">Debit Card</option>
                <option value="CASH">Petty Cash</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Beneficiary / Paid To</label>
            <input
              type="text"
              value={formData.paidTo}
              onChange={(e) => setFormData({ ...formData, paidTo: e.target.value })}
              placeholder="e.g. Power Holding Co, Vendor"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-xs"
            >
              Save Expense Entry
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
