import React, { useState, useEffect } from 'react';
import { Plus, Users, CreditCard, Phone, DollarSign, History } from 'lucide-react';
import { Customer } from '../../types';
import { api } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { DataTable, Column } from '../../components/common/DataTable';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';

export const CustomersPage: React.FC = () => {
  const { hasRole } = useAuth();
  const { formatMoney } = useSettings();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // New Customer Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    allergies: '',
    creditLimit: 50000,
  });

  // Payment Settlement Modal
  const [selectedCust, setSelectedCust] = useState<Customer | null>(null);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'CARD' | 'TRANSFER'>('CASH');
  const [paymentNotes, setPaymentNotes] = useState('Outstanding debt partial recovery');

  const fetchCustomers = async () => {
    setIsLoading(true);
    const res = await api.getCustomers();
    if (res.success && res.data) {
      setCustomers(res.data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName.trim()) return;

    const allergiesArray = formData.allergies
      ? formData.allergies.split(',').map((a) => a.trim()).filter(Boolean)
      : [];

    const res = await api.createCustomer({
      ...formData,
      allergies: allergiesArray,
    });

    if (res.success && res.data) {
      setCustomers((prev) => [res.data, ...prev]);
      setIsModalOpen(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCust || !paymentAmount || Number(paymentAmount) <= 0) return;

    const res = await api.recordCustomerPayment(selectedCust.id, {
      amount: Number(paymentAmount),
      paymentMethod,
      notes: paymentNotes,
    });

    if (res.success && res.data) {
      setCustomers((prev) =>
        prev.map((c) => (c.id === selectedCust.id ? res.data.customer : c))
      );
      setIsPaymentOpen(false);
    }
  };

  const columns: Column<Customer>[] = [
    {
      header: 'Patient / Customer',
      accessor: 'fullName',
      sortable: true,
      render: (c) => (
        <div>
          <span className="font-bold text-slate-900">{c.fullName}</span>
          <span className="text-xs text-slate-500 block">{c.address || 'Address on file'}</span>
        </div>
      ),
    },
    {
      header: 'Contact Info',
      accessor: 'phone',
      render: (c) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800">{c.phone || 'No phone'}</p>
          <p className="text-slate-500">{c.email || 'No email'}</p>
        </div>
      ),
    },
    {
      header: 'Clinical Allergies',
      render: (c) => (
        <div className="text-xs">
          {c.allergies && c.allergies.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {c.allergies.map((a, idx) => (
                <span key={idx} className="bg-rose-50 text-rose-700 border border-rose-200 px-1.5 py-0.5 rounded text-[10px] font-bold">
                  {a}
                </span>
              ))}
            </div>
          ) : (
            <span className="text-slate-400">NKDA (No Known Drug Allergies)</span>
          )}
        </div>
      ),
    },
    {
      header: 'Outstanding Balance',
      accessor: 'outstandingBalance',
      sortable: true,
      render: (c) => (
        <div>
          <span
            className={`font-bold text-sm ${
              c.outstandingBalance > 0 ? 'text-rose-700' : 'text-slate-700'
            }`}
          >
            {formatMoney(c.outstandingBalance)}
          </span>
          <span className="text-[11px] text-slate-400 block">
            Credit Limit: {formatMoney(c.creditLimit)}
          </span>
        </div>
      ),
    },
    {
      header: 'Total Purchases',
      accessor: 'totalPurchases',
      sortable: true,
      render: (c) => (
        <span className="font-bold text-xs text-slate-800">{formatMoney(c.totalPurchases)}</span>
      ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (c) => (
        <div className="flex items-center justify-end gap-1.5">
          {c.outstandingBalance > 0 && hasRole(['ADMIN', 'MANAGER', 'CASHIER']) && (
            <button
              type="button"
              onClick={() => {
                setSelectedCust(c);
                setPaymentAmount(c.outstandingBalance.toFixed(2));
                setIsPaymentOpen(true);
              }}
              className="px-2.5 py-1 text-xs font-bold bg-emerald-50 text-emerald-800 hover:bg-emerald-100 rounded-lg transition-colors border border-emerald-200"
            >
              Collect Payment
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Patients & Customer Debtors Directory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Patient health profiles, drug allergy flags, and credit ledger receivables.
          </p>
        </div>

        {hasRole(['ADMIN', 'MANAGER', 'PHARMACIST', 'CASHIER']) && (
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Register New Patient</span>
          </button>
        )}
      </div>

      {/* Main Table */}
      <DataTable
        data={customers}
        columns={columns}
        searchPlaceholder="Search patients by name, phone, email, or address..."
        searchKeys={['fullName', 'phone', 'email', 'address']}
        exportFileName="patients_customers_directory"
        isLoading={isLoading}
      />

      {/* Add Patient Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Register New Patient Profile"
        maxWidth="md"
      >
        <form onSubmit={handleCreateCustomer} className="space-y-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Full Name *</label>
            <input
              type="text"
              required
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Phone Number</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Email Address</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Residential Address</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              Known Drug Allergies (Comma separated, e.g. Penicillin, Sulfa)
            </label>
            <input
              type="text"
              value={formData.allergies}
              onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
              placeholder="e.g. Penicillin, NSAIDs"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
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
              Create Patient Profile
            </button>
          </div>
        </form>
      </Modal>

      {/* Collect Payment Modal */}
      {selectedCust && (
        <Modal
          isOpen={isPaymentOpen}
          onClose={() => setIsPaymentOpen(false)}
          title={`Collect Debt Settlement: ${selectedCust.fullName}`}
          maxWidth="md"
        >
          <form onSubmit={handleRecordPayment} className="space-y-4">
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-xs">
              <div>
                <p className="font-semibold text-amber-900">Total Outstanding Balance</p>
                <p className="text-lg font-bold text-amber-950">{formatMoney(selectedCust.outstandingBalance)}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Amount to Settle *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Payment Mode</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="CASH">Cash</option>
                  <option value="CARD">Card POS</option>
                  <option value="TRANSFER">Bank Transfer</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Receipt / Ledger Memo</label>
              <input
                type="text"
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsPaymentOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-xs"
              >
                Confirm Settlement
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
