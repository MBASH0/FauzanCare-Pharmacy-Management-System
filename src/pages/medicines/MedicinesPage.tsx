import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Barcode, AlertTriangle, Layers, Pill, CheckCircle2 } from 'lucide-react';
import { Medicine, MedicineCategory, DosageForm } from '../../types';
import { api } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { DataTable, Column } from '../../components/common/DataTable';
import { Badge, getCategoryBadgeVariant } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { BarcodeGeneratorModal } from '../../components/common/BarcodeGeneratorModal';
import { medicineCategories, dosageForms } from '../../config/appConfig';

export const MedicinesPage: React.FC = () => {
  const { user, hasRole } = useAuth();
  const { formatMoney } = useSettings();

  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('');

  // Add / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<Medicine | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    genericName: '',
    categoryId: 'Antibiotics',
    dosageForm: 'Tablet' as DosageForm,
    strength: '',
    manufacturer: '',
    purchasePrice: 0,
    sellingPrice: 0,
    reorderLevel: 20,
    barcode: '',
    shelfLocation: '',
    prescriptionRequired: false,
    notes: '',
  });

  // Barcode Label Modal
  const [labelMed, setLabelMed] = useState<Medicine | null>(null);
  const [isLabelModalOpen, setIsLabelModalOpen] = useState(false);

  const fetchMedicines = async () => {
    setIsLoading(true);
    const res = await api.getMedicines({
      categoryId: selectedCategory || undefined,
    });
    if (res.success && res.data) {
      setMedicines(res.data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchMedicines();
  }, [selectedCategory]);

  const handleOpenAdd = () => {
    setEditingMed(null);
    setFormData({
      name: '',
      genericName: '',
      categoryId: medicineCategories[0] || 'Antibiotics',
      dosageForm: 'Tablet',
      strength: '',
      manufacturer: '',
      purchasePrice: 0,
      sellingPrice: 0,
      reorderLevel: 20,
      barcode: `890${Date.now().toString().slice(-9)}`,
      shelfLocation: 'Shelf A-1',
      prescriptionRequired: false,
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (med: Medicine) => {
    setEditingMed(med);
    setFormData({
      name: med.name,
      genericName: med.genericName,
      categoryId: med.categoryId,
      dosageForm: med.dosageForm,
      strength: med.strength,
      manufacturer: med.manufacturer,
      purchasePrice: med.purchasePrice,
      sellingPrice: med.sellingPrice,
      reorderLevel: med.reorderLevel,
      barcode: med.barcode || '',
      shelfLocation: med.shelfLocation || '',
      prescriptionRequired: med.prescriptionRequired,
      notes: med.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleSaveMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.genericName.trim()) return;

    if (editingMed) {
      const res = await api.updateMedicine(editingMed.id, formData);
      if (res.success && res.data) {
        setMedicines((prev) => prev.map((m) => (m.id === editingMed.id ? res.data : m)));
        setIsModalOpen(false);
      }
    } else {
      const res = await api.createMedicine(formData);
      if (res.success && res.data) {
        setMedicines((prev) => [res.data, ...prev]);
        setIsModalOpen(false);
      }
    }
  };

  const columns: Column<Medicine>[] = [
    {
      header: 'Medicine / Generic',
      accessor: 'name',
      sortable: true,
      render: (m) => (
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-900">{m.name}</span>
            {m.prescriptionRequired && (
              <Badge variant="danger" size="sm">Rx Required</Badge>
            )}
          </div>
          <p className="text-xs text-slate-500">{m.genericName} • {m.strength}</p>
        </div>
      ),
    },
    {
      header: 'Category & Form',
      accessor: 'categoryId',
      sortable: true,
      render: (m) => (
        <div>
          <Badge variant={getCategoryBadgeVariant(m.categoryId)} size="sm">
            {m.categoryId}
          </Badge>
          <span className="text-xs text-slate-500 font-medium block mt-0.5">{m.dosageForm}</span>
        </div>
      ),
    },
    {
      header: 'Stock Level',
      accessor: 'currentQuantity',
      sortable: true,
      render: (m) => {
        const isLow = m.currentQuantity <= m.reorderLevel;
        return (
          <div>
            <span
              className={`font-bold text-sm ${
                m.currentQuantity === 0
                  ? 'text-rose-600'
                  : isLow
                  ? 'text-amber-600'
                  : 'text-slate-900'
              }`}
            >
              {m.currentQuantity} units
            </span>
            <span className="text-[11px] text-slate-400 block">
              Reorder at: {m.reorderLevel}
            </span>
          </div>
        );
      },
    },
    {
      header: 'Pricing',
      accessor: 'sellingPrice',
      sortable: true,
      render: (m) => (
        <div>
          <span className="font-bold text-slate-900">{formatMoney(m.sellingPrice)}</span>
          <span className="text-[11px] text-slate-400 block">Cost: {formatMoney(m.purchasePrice)}</span>
        </div>
      ),
    },
    {
      header: 'Location / SKU',
      accessor: 'shelfLocation',
      render: (m) => (
        <div className="text-xs">
          <span className="font-medium text-slate-700">{m.shelfLocation || 'Shelf Unset'}</span>
          <span className="text-[11px] text-slate-400 font-mono block">{m.sku}</span>
        </div>
      ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (m) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => {
              setLabelMed(m);
              setIsLabelModalOpen(true);
            }}
            className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-slate-100 rounded-lg transition-colors"
            title="Generate Barcode Label"
          >
            <Barcode className="w-4 h-4" />
          </button>
          {hasRole(['ADMIN', 'MANAGER', 'INVENTORY_MANAGER', 'PHARMACIST']) && (
            <button
              type="button"
              onClick={() => handleOpenEdit(m)}
              className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-slate-100 rounded-lg transition-colors"
              title="Edit Medicine"
            >
              <Edit2 className="w-4 h-4" />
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
            Medicines Formulary & Catalog
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Complete active pharmaceutical formulary, dosage, pricing, and stock monitoring.
          </p>
        </div>

        {hasRole(['ADMIN', 'MANAGER', 'INVENTORY_MANAGER', 'PHARMACIST']) && (
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-extrabold text-white bg-linear-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-xl shadow-xs shadow-emerald-200 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Medicine</span>
          </button>
        )}
      </div>

      {/* Main Table */}
      <DataTable
        data={medicines}
        columns={columns}
        searchPlaceholder="Search medicines by name, generic, barcode or SKU..."
        searchKeys={['name', 'genericName', 'barcode', 'sku', 'manufacturer']}
        exportFileName="medicines_formulary"
        isLoading={isLoading}
        filterComponent={
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none"
          >
            <option value="">All Categories</option>
            {medicineCategories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        }
      />

      {/* Add / Edit Medicine Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingMed ? `Edit Medicine: ${editingMed.name}` : 'Register New Medicine to Formulary'}
        maxWidth="2xl"
      >
        <form onSubmit={handleSaveMedicine} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Brand / Trade Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Amoxil 500mg"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Generic Active Ingredient *</label>
              <input
                type="text"
                required
                value={formData.genericName}
                onChange={(e) => setFormData({ ...formData, genericName: e.target.value })}
                placeholder="e.g. Amoxicillin Trihydrate"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none bg-white"
              >
                {medicineCategories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Dosage Form</label>
              <select
                value={formData.dosageForm}
                onChange={(e) => setFormData({ ...formData, dosageForm: e.target.value as DosageForm })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none bg-white"
              >
                {dosageForms.map((df) => (
                  <option key={df} value={df}>{df}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Strength / Volume</label>
              <input
                type="text"
                value={formData.strength}
                onChange={(e) => setFormData({ ...formData, strength: e.target.value })}
                placeholder="e.g. 500mg, 100ml"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Purchase Price Cost ({formatMoney(0).slice(0, 1)}) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={formData.purchasePrice || ''}
                onChange={(e) => setFormData({ ...formData, purchasePrice: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Selling Price Retail ({formatMoney(0).slice(0, 1)}) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={formData.sellingPrice || ''}
                onChange={(e) => setFormData({ ...formData, sellingPrice: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Reorder Alert Level</label>
              <input
                type="number"
                value={formData.reorderLevel || ''}
                onChange={(e) => setFormData({ ...formData, reorderLevel: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Manufacturer / Brand</label>
              <input
                type="text"
                value={formData.manufacturer}
                onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
                placeholder="e.g. GSK, Pfizer, Emzor"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Shelf / Storage Rack Location</label>
              <input
                type="text"
                value={formData.shelfLocation}
                onChange={(e) => setFormData({ ...formData, shelfLocation: e.target.value })}
                placeholder="e.g. Shelf A-2"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Barcode / EAN Number</label>
              <input
                type="text"
                value={formData.barcode}
                onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                placeholder="Scan or enter code"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="prescriptionRequired"
              checked={formData.prescriptionRequired}
              onChange={(e) => setFormData({ ...formData, prescriptionRequired: e.target.checked })}
              className="w-4 h-4 text-teal-600 rounded focus:ring-teal-500 border-slate-300"
            />
            <label htmlFor="prescriptionRequired" className="text-xs font-semibold text-slate-800">
              Prescription Required (Schedule / Ethical Drug)
            </label>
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
              {editingMed ? 'Save Changes' : 'Create Medicine'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Barcode Label Modal */}
      <BarcodeGeneratorModal
        isOpen={isLabelModalOpen}
        onClose={() => setIsLabelModalOpen(false)}
        medicine={labelMed}
      />
    </div>
  );
};
