import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';
import { Printer, Download, Copy, Check } from 'lucide-react';
import { Modal } from './Modal';
import { Medicine, Batch } from '../../types';
import { useSettings } from '../../context/SettingsContext';

interface BarcodeGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  medicine: Medicine | null;
  batch?: Batch | null;
}

export const BarcodeGeneratorModal: React.FC<BarcodeGeneratorModalProps> = ({
  isOpen,
  onClose,
  medicine,
  batch,
}) => {
  const { settings, formatMoney } = useSettings();
  const svgRef = useRef<SVGSVGElement>(null);
  const [copied, setCopied] = React.useState(false);

  const barcodeValue = batch ? batch.batchNumber : (medicine?.barcode || medicine?.sku || '000000000000');

  useEffect(() => {
    if (isOpen && svgRef.current && barcodeValue) {
      try {
        JsBarcode(svgRef.current, barcodeValue, {
          format: 'CODE128',
          lineColor: '#0f172a',
          width: 2,
          height: 55,
          displayValue: true,
          fontSize: 12,
          font: 'monospace',
          margin: 10,
        });
      } catch (err) {
        console.error('Barcode generation error:', err);
      }
    }
  }, [isOpen, barcodeValue]);

  if (!medicine) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(barcodeValue);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Generate Barcode Label" maxWidth="md">
      <div className="flex flex-col items-center space-y-6">
        {/* Printable Label Card */}
        <div
          id="printable-barcode-label"
          className="w-full max-w-xs bg-white p-5 rounded-xl border border-slate-300 shadow-sm text-center space-y-2 font-sans"
        >
          <div className="border-b border-slate-200 pb-2">
            <p className="text-[10px] uppercase font-bold text-teal-700 tracking-wider">
              {settings.pharmacyName}
            </p>
            <h4 className="text-xs font-bold text-slate-900 leading-tight mt-0.5">{medicine.name}</h4>
            <p className="text-[10px] text-slate-500">
              {medicine.dosageForm} • {medicine.strength}
            </p>
          </div>

          {/* Rendered SVG Barcode */}
          <div className="flex justify-center my-1 bg-white">
            <svg ref={svgRef} className="max-w-full" />
          </div>

          <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-[11px]">
            <div className="text-left">
              <span className="text-[9px] text-slate-400 block uppercase">Retail Price</span>
              <span className="font-bold text-slate-900">{formatMoney(medicine.sellingPrice)}</span>
            </div>
            {batch && (
              <div className="text-right">
                <span className="text-[9px] text-slate-400 block uppercase">Expiry Date</span>
                <span className="font-bold text-rose-700">{batch.expiryDate}</span>
              </div>
            )}
          </div>
        </div>

        {/* Action Controls */}
        <div className="w-full flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Code'}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg shadow-xs transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Sticker Label
          </button>
        </div>
      </div>
    </Modal>
  );
};
