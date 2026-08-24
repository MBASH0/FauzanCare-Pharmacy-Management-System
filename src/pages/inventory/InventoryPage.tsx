import React, { useState, useEffect } from 'react';
import { Package, PlusCircle, ArrowUpRight, ArrowDownLeft, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { InventoryTransaction, Medicine, Batch } from '../../types';
import { api } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { DataTable, Column } from '../../components/common/DataTable';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { formatDateTime } from '../../config/appConfig';

export const InventoryPage: React.FC = () => {
  const { hasRole } = useAuth();
  const { formatMoney } = useSettings();

  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Adjustment Modal
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [adjustData, setAdjustData] = useState({
    medicineId: '',
    batchId: '',
    adjustmentType: 'STOCK_OUT',
    quantity: 1,
    reason: 'Damaged packaging during handling',
  });

  const loadData = async () => {
    setIsLoading(true);
    const [txRes, medRes, batchRes] = await Promise.all([
      api.getInventoryTransactions(),
      api.getMedicines(),
      api.getBatches(),
    ]);

    if (txRes.success && txRes.data) setTransactions(txRes.data);
    if (medRes.success && medRes.data) {
      setMedicines(medRes.data);
      if (medRes.data.length > 0 && !adjustData.medicineId) {
        setAdjustData((prev) => ({ ...prev, medicineId: medRes.data[0].id }));
      }
    }
    if (batchRes.success && batchRes.data) setBatches(batchRes.data);
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustData.medicineId || !adjustData.quantity || !adjustData.reason) return;

    const res = await api.adjustStock(adjustData);
    if (res.success) {
      setIsAdjustModalOpen(false);
      loadData(); // reload transactions and stock
    } else {
      alert(res.error || 'Failed to adjust stock');
    }
  };

  const columns: Column<InventoryTransaction>[] = [
    {
      header: 'Timestamp',
      accessor: 'createdAt',
      sortable: true,
      render: (tx) => (
        <span className="text-xs font-mono text-slate-600">{formatDateTime(tx.createdAt)}</span>
      ),
    },
    {
      header: 'Medicine Product',
      accessor: 'medicineName',
      sortable: true,
      render: (tx) => (
        <div>
          <span className="font-bold text-slate-900">{tx.medicineName}</span>
          {tx.batchNumber && (
            <span className="text-[11px] text-slate-500 font-mono block">
              Batch: {tx.batchNumber}
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Movement Type',
      accessor: 'type',
      render: (tx) => {
        const isPositive = ['PURCHASE_RECEIPT', 'SALE_RETURN', 'INITIAL_STOCK'].includes(tx.type) || tx.quantity > 0;
        const variants: Record<string, any> = {
          PURCHASE_RECEIPT: 'success',
          SALE: 'neutral',
          SALE_RETURN: 'info',
          DAMAGE: 'danger',
          EXPIRED: 'danger',
          MANUAL_ADJUSTMENT: 'warning',
        };
        return (
          <div className="flex items-center gap-1.5">
            {isPositive ? (
              <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <ArrowUpRight className="w-3.5 h-3.5 text-rose-600" />
            )}
            <Badge variant={variants[tx.type] || 'neutral'} size="sm">
              {tx.type.replace(/_/g, ' ')}
            </Badge>
          </div>
        );
      },
    },
    {
      header: 'Quantity Delta',
      accessor: 'quantity',
      sortable: true,
      render: (tx) => {
        const isAddition = tx.quantity > 0;
        return (
          <span
            className={`font-mono font-bold text-xs ${
              isAddition ? 'text-emerald-700' : 'text-slate-800'
            }`}
          >
            {isAddition ? `+${tx.quantity}` : tx.quantity} units
          </span>
        );
      },
    },
    {
      header: 'Stock Result (Before → After)',
      render: (tx) => (
        <span className="text-xs font-mono text-slate-600">
          {tx.previousQuantity} → <strong className="text-slate-900">{tx.newQuantity}</strong>
        </span>
      ),
    },
    {
      header: 'Audit Reason / Actor',
      render: (tx) => (
        <div className="text-xs">
          <p className="text-slate-700 font-medium">{tx.reason || 'Standard operational flow'}</p>
          <p className="text-[11px] text-slate-400">By: {tx.actorName || 'System'}</p>
        </div>
      ),
    },
  ];

  const availableBatchesForSelectedMed = batches.filter(
    (b) => b.medicineId === adjustData.medicineId && b.quantityRemaining > 0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Inventory & Stock Adjustment Ledger
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Immutable perpetual stock ledger tracking every unit movement, adjustment, write-off, and return.
          </p>
        </div>

        {hasRole(['ADMIN', 'MANAGER', 'INVENTORY_MANAGER']) && (
          <button
            type="button"
            onClick={() => setIsAdjustModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-xs transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Manual Stock Adjustment</span>
          </button>
        )}
      </div>

      {/* Main Table */}
      <DataTable
        data={transactions}
        columns={columns}
        searchPlaceholder="Search inventory audit log by medicine name, batch number, or reason..."
        searchKeys={['medicineName', 'batchNumber', 'reason', 'type', 'actorName']}
        exportFileName="inventory_transactions_ledger"
        isLoading={isLoading}
      />

      {/* Adjustment Modal */}
      <Modal
        isOpen={isAdjustModalOpen}
        onClose={() => setIsAdjustModalOpen(false)}
        title="Record Stock Adjustment / Write-off"
        maxWidth="md"
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Medicine *</label>
            <select
              value={adjustData.medicineId}
              onChange={(e) => setAdjustData({ ...adjustData, medicineId: e.target.value, batchId: '' })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 bg-white"
            >
              {medicines.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} (Current stock: {m.currentQuantity})
                </option>
              ))}
            </select>
          </div>

          {availableBatchesForSelectedMed.length > 0 && (
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Select Specific Batch (Optional)</label>
              <select
                value={adjustData.batchId}
                onChange={(e) => setAdjustData({ ...adjustData, batchId: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 bg-white"
              >
                <option value="">Auto-deduct from oldest active batch (FEFO)</option>
                {availableBatchesForSelectedMed.map((b) => (
                  <option key={b.id} value={b.id}>
                    Batch {b.batchNumber} (Exp: {b.expiryDate}, Remaining: {b.quantityRemaining})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Adjustment Type</label>
              <select
                value={adjustData.adjustmentType}
                onChange={(e) => setAdjustData({ ...adjustData, adjustmentType: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 bg-white"
              >
                <option value="STOCK_OUT">Stock Reduction (-)</option>
                <option value="STOCK_IN">Stock Addition (+)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Quantity (Units) *</label>
              <input
                type="number"
                min="1"
                required
                value={adjustData.quantity || ''}
                onChange={(e) => setAdjustData({ ...adjustData, quantity: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Auditable Justification Reason *</label>
            <select
              value={adjustData.reason}
              onChange={(e) => setAdjustData({ ...adjustData, reason: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 bg-white mb-2"
            >
              <option value="Damaged packaging during handling">Damaged packaging during handling</option>
              <option value="Expired during storage">Expired during storage (Quarantine Write-off)</option>
              <option value="Physical count audit discrepancy">Physical count audit discrepancy</option>
              <option value="Supplier bonus sample pack">Supplier bonus sample pack</option>
              <option value="Clinical laboratory usage">Clinical laboratory usage</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAdjustModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-xs"
            >
              Confirm Adjustment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
