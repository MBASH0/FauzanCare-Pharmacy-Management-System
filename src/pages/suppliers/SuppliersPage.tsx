import React, { useState, useEffect } from 'react';
import { Plus, Truck, DollarSign, Building, Phone, Mail } from 'lucide-react';
import { Supplier } from '../../types';
import { api } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { DataTable, Column } from '../../components/common/DataTable';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';

export const SuppliersPage: React.FC = () => {
  const { hasRole } = useAuth();
  const { formatMoney } = useSettings();

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // New Supplier Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    contactPerson: '',
    email: '',
    phone: '',
    address: '',
    taxNumber: '',
  });

  // Supplier Settlement Modal
  const [selectedSup, setSelectedSup] = useState<Supplier | null>(null);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'TRANSFER' | 'CARD' | 'CASH'>('TRANSFER');
  const [notes, setNotes] = useState('Supplier wholesale invoice settlement');

  const fetchSuppliers = async () => {
    setIsLoading(true);
    const res = await api.getSuppliers();
    if (res.success && res.data) {
      setSuppliers(res.data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    const res = await api.createSupplier(formData);
    if (res.success && res.data) {
      setSuppliers((prev) => [res.data, ...prev]);
      setIsModalOpen(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSup || !paymentAmount || Number(paymentAmount) <= 0) return;

    const res = await api.recordSupplierPayment(selectedSup.id, {
      amount: Number(paymentAmount),
      paymentMethod,
      notes,
    });

    if (res.success && res.data) {
      setSuppliers((prev) =>
        prev.map((s) => (s.id === selectedSup.id ? res.data.supplier : s))
      );
      setIsPaymentOpen(false);
    }
  };

  const columns: Column<Supplier>[] = [
    {
      header: 'Supplier / Distributor',
      accessor: 'name',
      sortable: true,
      render: (s) => (
        <div>
          <span className="font-bold text-slate-900">{s.name}</span>
          <span className="text-xs text-slate-500 block">Contact: {s.contactPerson || 'Sales Desk'}</span>
        </div>
      ),
    },
    {
      header: 'Contact Info',
      accessor: 'phone',
      render: (s) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800">{s.phone || 'No phone'}</p>
          <p className="text-slate-500">{s.email || 'No email'}</p>
        </div>
      ),
    },
    {
      header: 'Address / Tax ID',
      accessor: 'address',
      render: (s) => (
        <div className="text-xs">
          <p className="text-slate-700">{s.address || 'Warehouse Location'}</p>
          <p className="text-[11px] text-slate-400 font-mono">TIN: {s.taxNumber || 'N/A'}</p>
        </div>
      ),
    },
    {
      header: 'Outstanding Payable',
      accessor: 'outstandingPayable',
      sortable: true,
      render: (s) => (
        <span
          className={`font-bold text-sm ${
            s.outstandingPayable > 0 ? 'text-amber-700' : 'text-slate-700'
          }`}
        >
          {formatMoney(s.outstandingPayable)}
        </span>
      ),
    },
    {
      header: 'Total Procured',
      accessor: 'totalPurchases',
      sortable: true,
      render: (s) => (
        <span className="font-bold text-xs text-slate-800">{formatMoney(s.totalPurchases)}</span>
      ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (s) => (
        <div className="flex items-center justify-end gap-1.5">
          {s.outstandingPayable > 0 && hasRole(['ADMIN', 'MANAGER']) && (
            <button
              type="button"
              onClick={() => {
                setSelectedSup(s);
                setPaymentAmount(s.outstandingPayable.toFixed(2));
                setIsPaymentOpen(true);
              }}
              className="px-2.5 py-1 text-xs font-bold bg-teal-50 text-teal-800 hover:bg-teal-100 rounded-lg transition-colors border border-teal-200"
            >
              Pay Supplier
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
            Wholesale Suppliers & Distributors
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Verified pharmaceutical distributors, supplier credit ledgers, and accounts payable.
          </p>
        </div>

        {hasRole(['ADMIN', 'MANAGER', 'INVENTORY_MANAGER']) && (
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Supplier Account</span>
          </button>
        )}
      </div>

      {/* Main Table */}
      <DataTable
        data={suppliers}
        columns={columns}
        searchPlaceholder="Search suppliers by name, contact person, email, or TIN..."
        searchKeys={['name', 'contactPerson', 'email', 'phone', 'taxNumber']}
        exportFileName="suppliers_directory"
        isLoading={isLoading}
      />

      {/* Add Supplier Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Register New Wholesale Supplier"
        maxWidth="md"
      >
        <form onSubmit={handleCreateSupplier} className="space-y-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Company / Distributor Name *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Contact Person</label>
              <input
                type="text"
                value={formData.contactPerson}
                onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Phone Number</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Email Address</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Tax Identification Number (TIN)</label>
              <input
                type="text"
                value={formData.taxNumber}
                onChange={(e) => setFormData({ ...formData, taxNumber: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Warehouse Address</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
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
              Register Supplier
            </button>
          </div>
        </form>
      </Modal>

      {/* Settle Supplier Payable Modal */}
      {selectedSup && (
        <Modal
          isOpen={isPaymentOpen}
          onClose={() => setIsPaymentOpen(false)}
          title={`Settle Payable to: ${selectedSup.name}`}
          maxWidth="md"
        >
          <form onSubmit={handleRecordPayment} className="space-y-4">
            <div className="p-3.5 bg-teal-50 border border-teal-200 rounded-xl flex items-center justify-between text-xs">
              <div>
                <p className="font-semibold text-teal-900">Total Outstanding Payable</p>
                <p className="text-lg font-bold text-teal-950">{formatMoney(selectedSup.outstandingPayable)}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Payment Amount *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="TRANSFER">Bank Transfer / EFT</option>
                  <option value="CARD">Corporate Card</option>
                  <option value="CASH">Petty Cash</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Voucher / Bank Reference</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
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
                Record Outflow
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
