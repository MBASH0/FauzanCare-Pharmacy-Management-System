import React, { useState, useEffect, useRef } from 'react';
import { Scan, Search, Camera, AlertCircle, Check, Loader2 } from 'lucide-react';
import { Modal } from './Modal';
import { api } from '../../services/api';
import { Medicine } from '../../types';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMedicineScanned: (medicine: Medicine) => void;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  onMedicineScanned,
}) => {
  const [barcodeInput, setBarcodeInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scannedMedicine, setScannedMedicine] = useState<Medicine | null>(null);
  const [useCamera, setUseCamera] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto focus input on modal open to catch hardware USB scanner keystrokes
  useEffect(() => {
    if (isOpen) {
      setBarcodeInput('');
      setError(null);
      setScannedMedicine(null);
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  const handleLookup = async (codeToSearch: string) => {
    const code = codeToSearch.trim();
    if (!code) return;

    setIsLoading(true);
    setError(null);
    setScannedMedicine(null);

    const res = await api.getMedicineByBarcode(code);
    setIsLoading(false);

    if (res.success && res.data) {
      setScannedMedicine(res.data);
      onMedicineScanned(res.data);
      // Auto-close after brief confirmation
      setTimeout(() => {
        onClose();
      }, 700);
    } else {
      setError(res.error || `No registered medicine found with barcode/SKU: "${code}"`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleLookup(barcodeInput);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Barcode Scanner / Quick Lookup" maxWidth="md">
      <div className="space-y-5">
        {/* Scanner Method Tabs */}
        <div className="flex rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setUseCamera(false)}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
              !useCamera ? 'bg-white text-teal-800 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            USB Scanner / Keyboard Entry
          </button>
          <button
            type="button"
            onClick={() => setUseCamera(true)}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
              useCamera ? 'bg-white text-teal-800 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Camera Scanner
          </button>
        </div>

        {!useCamera ? (
          <div className="space-y-4">
            <div className="text-center p-6 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
              <div className="w-12 h-12 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center mx-auto mb-3">
                <Scan className="w-6 h-6 animate-pulse" />
              </div>
              <p className="text-sm font-semibold text-slate-800">Ready to Scan</p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">
                Point physical USB barcode gun at the medicine package or manually enter the barcode/SKU below.
              </p>
            </div>

            <div className="relative">
              <input
                ref={inputRef}
                type="text"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Scan or type barcode (e.g. 890123456001)..."
                className="w-full pl-4 pr-10 py-3 bg-white border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleLookup(barcodeInput)}
                disabled={isLoading || !barcodeInput.trim()}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-teal-600 hover:bg-teal-50 rounded-lg disabled:opacity-40"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative aspect-video rounded-xl bg-slate-900 overflow-hidden flex flex-col items-center justify-center text-white border border-slate-800">
              <Camera className="w-8 h-8 text-teal-400 mb-2 animate-pulse" />
              <p className="text-xs font-semibold text-slate-200">Camera Viewfinder Active</p>
              <p className="text-[11px] text-slate-400">Align barcode within the target box</p>

              {/* Aiming Reticle */}
              <div className="w-48 h-24 border-2 border-teal-400/80 rounded-lg absolute animate-pulse pointer-events-none" />
            </div>

            <div className="flex gap-2">
              {['890123456001', '890123456002', '890123456003'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => handleLookup(sample)}
                  className="flex-1 py-1.5 text-[11px] font-mono bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 transition-colors"
                >
                  Demo #{sample.slice(-4)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Scan Status Feedback */}
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2.5 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {scannedMedicine && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between text-xs text-emerald-800 animate-in fade-in">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-emerald-100 rounded-full text-emerald-700">
                <Check className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-sm text-emerald-900">{scannedMedicine.name}</p>
                <p className="text-xs text-emerald-700">
                  {scannedMedicine.dosageForm} • {scannedMedicine.strength} • Stock: {scannedMedicine.currentQuantity} units
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
