import React, { useState } from 'react';
import { RotateCcw, Search, AlertCircle, CheckCircle2, DollarSign, Package } from 'lucide-react';
import { api } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { Sale } from '../../types';
import { Badge } from '../../components/common/Badge';
import { formatDateTime } from '../../config/appConfig';

export const ReturnsPage: React.FC = () => {
  const { hasRole } = useAuth();
  const { formatMoney } = useSettings();

  const [receiptLookup, setReceiptLookup] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sale, setSale] = useState<Sale | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Return Form State
  const [selectedItems, setSelectedItems] = useState<Record<string, number>>({});
  const [refundMethod, setRefundMethod] = useState<'CASH' | 'CARD' | 'CREDIT'>('CASH');
  const [restockStatus, setRestockStatus] = useState<'RESTOCKED' | 'DAMAGED_DISCARDED'>('RESTOCKED');
  const [reason, setReason] = useState('Patient adverse drug reaction / Doctor changed regimen');

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiptLookup.trim()) return;

    setIsLoading(true);
    setError(null);
    setSuccessMsg(null);
    setSale(null);

    const res = await api.getSaleById(receiptLookup.trim());
    setIsLoading(false);

    if (res.success && res.data) {
      setSale(res.data);
      const initSelected: Record<string, number> = {};
      res.data.items.forEach((item: any) => {
        initSelected[item.medicineId] = 0;
      });
      setSelectedItems(initSelected);
    } else {
      setError(res.error || `No transaction found for receipt #${receiptLookup}`);
    }
  };

  const handleProcessReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sale) return;

    const returnItemsPayload = Object.entries(selectedItems)
      .filter(([_, qty]) => (qty as number) > 0)
      .map(([medicineId, qty]) => {
        const item = sale.items.find((i) => i.medicineId === medicineId);
        return {
          medicineId,
          batchId: item?.batchId,
          batchNumber: item?.batchNumber || 'UNKNOWN',
          quantity: qty as number,
          unitPrice: item?.unitPrice || 0,
        };
      });

    if (returnItemsPayload.length === 0) {
      setError('Please select at least one item quantity to return.');
      return;
    }

    setIsLoading(true);
    setError(null);

    const res = await api.processReturn({
      saleId: sale.id,
      items: returnItemsPayload,
      refundMethod,
      restockStatus,
      reason,
    });
    setIsLoading(false);

    if (res.success && res.data) {
      setSuccessMsg(`Return record #${res.data.returnNumber} created successfully. Total refunded: ${formatMoney(res.data.totalRefundAmount)}`);
      setSale(null);
      setReceiptLookup('');
    } else {
      setError(res.error || 'Failed to process return and refund.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">
          Customer Returns, Restocking & Refunds
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Process verified customer product returns, inventory restock adjustments, and cash/ledger refunds.
        </p>
      </div>

      {/* Lookup Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-4 max-w-xl">
        <h3 className="text-sm font-bold text-slate-900">1. Look up Original Sale Receipt</h3>
        <form onSubmit={handleLookup} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              value={receiptLookup}
              onChange={(e) => setReceiptLookup(e.target.value)}
              placeholder="Enter Receipt Number (e.g. RCP-20260224-001)..."
              className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-xs"
          >
            {isLoading ? 'Searching...' : 'Find Receipt'}
          </button>
        </form>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5 text-xs text-emerald-800">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
      </div>

      {/* Sale Details & Item Selection */}
      {sale && (
        <form onSubmit={handleProcessReturn} className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Receipt #{sale.receiptNumber} • {sale.customerName || 'Walk-in Patient'}
              </h3>
              <p className="text-xs text-slate-500">
                Date: {formatDateTime(sale.createdAt)} • Cashier: {sale.cashierName} • Original Total: {formatMoney(sale.totalAmount)}
              </p>
            </div>
            <Badge variant="emerald">COMPLETED SALE</Badge>
          </div>

          {/* Items Selector */}
          <div className="space-y-3">
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
              2. Select Items to Return
            </label>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {sale.items.map((item) => (
                <div key={item.medicineId} className="p-4 flex items-center justify-between text-xs bg-slate-50/30">
                  <div>
                    <h5 className="font-bold text-slate-900">{item.medicineName}</h5>
                    <p className="text-slate-500">
                      Batch: {item.batchNumber} • Sold: {item.quantity} units @ {formatMoney(item.unitPrice)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-slate-600 font-medium">Return Qty:</span>
                    <input
                      type="number"
                      min="0"
                      max={item.quantity}
                      value={selectedItems[item.medicineId] || 0}
                      onChange={(e) => {
                        const val = Math.min(item.quantity, Math.max(0, Number(e.target.value)));
                        setSelectedItems({ ...selectedItems, [item.medicineId]: val });
                      }}
                      className="w-16 px-2 py-1 text-center font-bold text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Refund Parameters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Refund Method</label>
              <select
                value={refundMethod}
                onChange={(e) => setRefundMethod(e.target.value as any)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="CASH">Cash Refund</option>
                <option value="CARD">Card POS Reversal</option>
                <option value="CREDIT">Patient Account Credit</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Stock Handling</label>
              <select
                value={restockStatus}
                onChange={(e) => setRestockStatus(e.target.value as any)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="RESTOCKED">Restock into Active Batch</option>
                <option value="DAMAGED_DISCARDED">Discard as Damaged / Contaminated</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Reason for Return</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="Patient adverse drug reaction / Doctor changed regimen">Doctor changed regimen</option>
                <option value="Packaging seal compromised">Packaging seal compromised</option>
                <option value="Patient returned unconsumed blister pack">Patient returned unconsumed blister pack</option>
                <option value="Dispensed incorrect dosage form">Dispensed incorrect dosage form</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setSale(null)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Authorize Return & Refund</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
