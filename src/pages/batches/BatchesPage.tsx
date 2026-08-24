import React, { useState, useEffect } from 'react';
import { Plus, Clock, Layers, AlertTriangle, CheckCircle, Barcode } from 'lucide-react';
import { Batch, Medicine, Supplier } from '../../types';
import { api } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { DataTable, Column } from '../../components/common/DataTable';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { BarcodeGeneratorModal } from '../../components/common/BarcodeGeneratorModal';

export const BatchesPage: React.FC = () => {
  const { hasRole } = useAuth();
  const { formatMoney } = useSettings();

  const [batches, setBatches] = useState<Batch[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Add Batch Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    medicineId: '',
    batchNumber: '',
    expiryDate: '',
    manufacturingDate: '',
    initialQuantity: 100,
    purchasePrice: 0,
    sellingPrice: 0,
    supplierId: '',
    shelfLocation: 'Shelf A-1',
  });

  // Barcode Label
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [isLabelModalOpen, setIsLabelModalOpen] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    const [batchRes, medRes, supRes] = await Promise.all([
      api.getBatches(),
      api.getMedicines(),
      api.getSuppliers(),
    ]);

    if (batchRes.success && batchRes.data) setBatches(batchRes.data);
    if (medRes.success && medRes.data) {
      setMedicines(medRes.data);
      if (medRes.data.length > 0 && !formData.medicineId) {
        setFormData((prev) => ({ ...prev, medicineId: medRes.data[0].id }));
      }
    }
    if (supRes.success && supRes.data) setSuppliers(supRes.data);
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAdd = () => {
    const today = new Date();
    const futureExpiry = new Date(today.setMonth(today.getMonth() + 18)).toISOString().split('T')[0];
    const mfgDate = new Date().toISOString().split('T')[0];

    setFormData({
      medicineId: medicines[0]?.id || '',
      batchNumber: `BATCH-${Date.now().toString().slice(-6)}`,
      expiryDate: futureExpiry,
      manufacturingDate: mfgDate,
      initialQuantity: 100,
      purchasePrice: medicines[0]?.purchasePrice || 0,
      sellingPrice: medicines[0]?.sellingPrice || 0,
      supplierId: suppliers[0]?.id || '',
      shelfLocation: medicines[0]?.shelfLocation || 'Shelf A-1',
    });
    setIsModalOpen(true);
  };

  const handleMedicineChange = (medId: string) => {
    const med = medicines.find((m) => m.id === medId);
    setFormData((prev) => ({
      ...prev,
      medicineId: medId,
      purchasePrice: med ? med.purchasePrice : prev.purchasePrice,
      sellingPrice: med ? med.sellingPrice : prev.sellingPrice,
      shelfLocation: med?.shelfLocation || prev.shelfLocation,
    }));
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.medicineId || !formData.batchNumber || !formData.expiryDate) return;

    const res = await api.createBatch(formData);
    if (res.success && res.data) {
      setBatches((prev) => [res.data, ...prev]);
      setIsModalOpen(false);
    }
  };

  const columns: Column<Batch>[] = [
    {
      header: 'Batch Number',
      accessor: 'batchNumber',
      sortable: true,
      render: (b) => (
        <div>
          <span className="font-mono font-bold text-slate-900">{b.batchNumber}</span>
          <span className="text-[11px] text-slate-400 block">Mfg: {b.manufacturingDate || 'N/A'}</span>
        </div>
      ),
    },
    {
      header: 'Medicine Product',
      accessor: 'medicineName',
      sortable: true,
      render: (b) => (
        <div>
          <span className="font-bold text-slate-900">{b.medicineName}</span>
          <span className="text-xs text-slate-500 block">{b.shelfLocation || 'Shelf Main'}</span>
        </div>
      ),
    },
    {
      header: 'Expiry & FEFO Status',
      accessor: 'expiryDate',
      sortable: true,
      render: (b) => {
        const days = b.daysToExpiry !== undefined ? b.daysToExpiry : 999;
        let badgeVariant: any = 'success';
        let badgeText = `${b.expiryDate} (${days} days left)`;

        if (days < 0) {
          badgeVariant = 'danger';
          badgeText = `EXPIRED (${b.expiryDate})`;
        } else if (days <= 60) {
          badgeVariant = 'warning';
          badgeText = `Expiring Soon (${days}d left)`;
        }

        return (
          <div>
            <Badge variant={badgeVariant} size="sm">
              <Clock className="w-3 h-3" />
              <span>{badgeText}</span>
            </Badge>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              FEFO Priority: {days < 0 ? 'DO NOT DISPENSE' : days <= 60 ? 'HIGH PRIORITY' : 'NORMAL'}
            </span>
          </div>
        );
      },
    },
    {
      header: 'Quantity (Stock)',
      accessor: 'quantityRemaining',
      sortable: true,
      render: (b) => (
        <div>
          <span
            className={`font-bold text-sm ${
              b.quantityRemaining === 0
                ? 'text-slate-400'
                : b.quantityRemaining < 15
                ? 'text-amber-600'
                : 'text-slate-900'
            }`}
          >
            {b.quantityRemaining} units
          </span>
          <span className="text-[11px] text-slate-400 block">Initial: {b.initialQuantity}</span>
        </div>
      ),
    },
    {
      header: 'Unit Cost / Retail',
      accessor: 'sellingPrice',
      render: (b) => (
        <div className="text-xs">
          <span className="font-bold text-slate-900">{formatMoney(b.sellingPrice)}</span>
          <span className="text-[11px] text-slate-400 block">Cost: {formatMoney(b.purchasePrice)}</span>
        </div>
      ),
    },
    {
      header: 'Batch Status',
      accessor: 'status',
      render: (b) => {
        const variants: Record<string, any> = {
          ACTIVE: 'success',
          EXPIRED: 'danger',
          DEPLETED: 'neutral',
          QUARANTINED: 'warning',
        };
        return <Badge variant={variants[b.status] || 'neutral'} size="sm">{b.status}</Badge>;
      },
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (b) => {
        const med = medicines.find((m) => m.id === b.medicineId);
        return (
          <button
            type="button"
            onClick={() => {
              setSelectedBatch(b);
              setIsLabelModalOpen(true);
            }}
            className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-slate-100 rounded-lg transition-colors"
            title="Generate Batch Barcode Sticker"
          >
            <Barcode className="w-4 h-4" />
          </button>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            FEFO (First Expiry, First Out) Batch Management
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Strict regulatory batch expiration tracking, safety quarantine, and barcode tracking.
          </p>
        </div>

        {hasRole(['ADMIN', 'MANAGER', 'INVENTORY_MANAGER']) && (
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Receive New Batch</span>
          </button>
        )}
      </div>

      {/* Main Table */}
      <DataTable
        data={batches}
        columns={columns}
        searchPlaceholder="Search batches by Batch Number, Medicine Name, or Expiry Date..."
        searchKeys={['batchNumber', 'medicineName', 'expiryDate', 'status']}
        exportFileName="pharmacy_batches_fefo"
        isLoading={isLoading}
      />

      {/* Add Batch Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Receive / Register New Medicine Batch"
        maxWidth="lg"
      >
        <form onSubmit={handleCreateBatch} className="space-y-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Select Medicine *</label>
            <select
              value={formData.medicineId}
              onChange={(e) => handleMedicineChange(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 bg-white"
            >
              {medicines.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.dosageForm} • {m.strength})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Batch / Lot Number *</label>
              <input
                type="text"
                required
                value={formData.batchNumber}
                onChange={(e) => setFormData({ ...formData, batchNumber: e.target.value })}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Received Quantity (Units) *</label>
              <input
                type="number"
                min="1"
                required
                value={formData.initialQuantity || ''}
                onChange={(e) => setFormData({ ...formData, initialQuantity: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Manufacturing Date</label>
              <input
                type="date"
                value={formData.manufacturingDate}
                onChange={(e) => setFormData({ ...formData, manufacturingDate: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Expiration Date (FEFO) *</label>
              <input
                type="date"
                required
                value={formData.expiryDate}
                onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Wholesale Purchase Cost</label>
              <input
                type="number"
                step="0.01"
                value={formData.purchasePrice || ''}
                onChange={(e) => setFormData({ ...formData, purchasePrice: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Retail Selling Price</label>
              <input
                type="number"
                step="0.01"
                value={formData.sellingPrice || ''}
                onChange={(e) => setFormData({ ...formData, sellingPrice: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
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
              Confirm Batch Stock Entry
            </button>
          </div>
        </form>
      </Modal>

      {/* Barcode Label Modal */}
      {selectedBatch && (
        <BarcodeGeneratorModal
          isOpen={isLabelModalOpen}
          onClose={() => setIsLabelModalOpen(false)}
          medicine={medicines.find((m) => m.id === selectedBatch.medicineId) || null}
          batch={selectedBatch}
        />
      )}
    </div>
  );
};
