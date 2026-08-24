import React, { useRef } from 'react';
import { Printer, Download, CheckCircle2 } from 'lucide-react';
import { Sale } from '../../types';
import { useSettings } from '../../context/SettingsContext';
import { formatDateTime } from '../../config/appConfig';
import { Modal } from './Modal';

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  sale: Sale | null;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ isOpen, onClose, sale }) => {
  const { settings, formatMoney } = useSettings();
  const printRef = useRef<HTMLDivElement>(null);

  if (!sale) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Customer Receipt" subtitle={`Receipt #${sale.receiptNumber}`} maxWidth="md">
      <div className="flex flex-col items-center">
        {/* Actions Toolbar */}
        <div className="w-full flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Transaction Completed</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg shadow-2xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Receipt
            </button>
          </div>
        </div>

        {/* Printable Thermal Receipt Paper */}
        <div
          ref={printRef}
          className="w-full max-w-sm bg-white p-6 rounded-xl border border-slate-200 shadow-xs font-mono text-xs text-slate-800 space-y-4 print:border-none print:shadow-none print:p-0"
        >
          {/* Pharmacy Header */}
          <div className="text-center space-y-1 pb-3 border-b border-dashed border-slate-300">
            <h4 className="font-bold text-sm uppercase tracking-wide text-slate-900">{settings.pharmacyName}</h4>
            <p className="text-[11px] text-slate-600 leading-tight">{settings.pharmacyAddress}</p>
            <p className="text-[11px] text-slate-600">Tel: {settings.pharmacyPhone}</p>
            <p className="text-[11px] text-slate-600">{settings.pharmacyEmail}</p>
          </div>

          {/* Transaction Metadata */}
          <div className="space-y-1 text-[11px] text-slate-600 pb-3 border-b border-dashed border-slate-300">
            <div className="flex justify-between">
              <span>Receipt No:</span>
              <span className="font-bold text-slate-900">{sale.receiptNumber}</span>
            </div>
            <div className="flex justify-between">
              <span>Date/Time:</span>
              <span>{formatDateTime(sale.createdAt)}</span>
            </div>
            <div className="flex justify-between">
              <span>Cashier:</span>
              <span>{sale.cashierName}</span>
            </div>
            {sale.customerName && (
              <div className="flex justify-between">
                <span>Customer:</span>
                <span className="font-semibold text-slate-900">{sale.customerName}</span>
              </div>
            )}
            {sale.prescriptionNumber && (
              <div className="flex justify-between">
                <span>Prescription:</span>
                <span className="font-semibold text-teal-700">{sale.prescriptionNumber}</span>
              </div>
            )}
          </div>

          {/* Line Items Table */}
          <div className="space-y-2 pb-3 border-b border-dashed border-slate-300">
            <div className="grid grid-cols-12 font-bold text-[11px] uppercase border-b border-slate-200 pb-1">
              <span className="col-span-6">Item / Batch</span>
              <span className="col-span-2 text-center">Qty</span>
              <span className="col-span-4 text-right">Total</span>
            </div>

            {sale.items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 text-[11px] leading-tight">
                <div className="col-span-6 pr-1">
                  <p className="font-bold text-slate-900">{item.medicineName}</p>
                  <p className="text-[10px] text-slate-500">
                    Batch: {item.batchNumber} {item.expiryDate ? `(Exp: ${item.expiryDate})` : ''}
                  </p>
                </div>
                <div className="col-span-2 text-center self-center">{item.quantity}</div>
                <div className="col-span-4 text-right font-semibold self-center">
                  {formatMoney(item.totalPrice)}
                </div>
              </div>
            ))}
          </div>

          {/* Financial Calculation Summary */}
          <div className="space-y-1.5 text-[11px] pb-3 border-b border-dashed border-slate-300">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span>{formatMoney(sale.subtotal)}</span>
            </div>
            {sale.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Discount:</span>
                <span>-{formatMoney(sale.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>VAT / Tax ({settings.taxRate}%):</span>
              <span>{formatMoney(sale.taxAmount)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 border-t border-slate-200">
              <span>Grand Total:</span>
              <span>{formatMoney(sale.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-slate-600 pt-1">
              <span>Payment ({sale.paymentMethod}):</span>
              <span>{formatMoney(sale.amountPaid)}</span>
            </div>
            {sale.changeAmount > 0 && (
              <div className="flex justify-between font-semibold text-slate-900">
                <span>Change Given:</span>
                <span>{formatMoney(sale.changeAmount)}</span>
              </div>
            )}
          </div>

          {/* Footer Notice */}
          <div className="text-center space-y-2 text-[10px] text-slate-500 pt-1">
            <p className="leading-normal">{settings.receiptFooter}</p>
            <p className="font-mono text-[9px] text-slate-400">*** Thank you for your patronage ***</p>
          </div>
        </div>
      </div>
    </Modal>
  );
};
