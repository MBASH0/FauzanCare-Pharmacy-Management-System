import React, { useState, useEffect } from 'react';
import { Plus, FileText, CheckCircle2, AlertCircle, ShoppingCart, User } from 'lucide-react';
import { Prescription, Customer, Medicine } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { DataTable, Column } from '../../components/common/DataTable';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { formatDateTime } from '../../config/appConfig';
import { NavTab } from '../../components/layout/Sidebar';

interface PrescriptionsPageProps {
  onNavigateToPos?: () => void;
}

export const PrescriptionsPage: React.FC<PrescriptionsPageProps> = ({ onNavigateToPos }) => {
  const { user, hasRole } = useAuth();

  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // New Rx Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    patientName: '',
    patientPhone: '',
    patientAge: 32,
    patientGender: 'MALE',
    doctorName: 'Dr. Fauzan, MD',
    doctorClinic: 'FauzanCare Medical & Specialist Center',
    doctorLicense: 'MD-884920',
    diagnosis: 'Acute bacterial upper respiratory infection',
    medicines: [
      {
        medicineId: '',
        medicineName: '',
        dosage: '500mg',
        frequency: 'Three times daily (TID)',
        duration: '7 days',
        quantity: 21,
        instructions: 'Take after meals with plenty of water',
      },
    ],
  });

  const loadData = async () => {
    setIsLoading(true);
    const [rxRes, custRes, medRes] = await Promise.all([
      api.getPrescriptions(),
      api.getCustomers(),
      api.getMedicines(),
    ]);

    if (rxRes.success && rxRes.data) setPrescriptions(rxRes.data);
    if (custRes.success && custRes.data) setCustomers(custRes.data);
    if (medRes.success && medRes.data) {
      setMedicines(medRes.data);
      if (medRes.data.length > 0) {
        setFormData((prev) => ({
          ...prev,
          medicines: [
            {
              ...prev.medicines[0],
              medicineId: medRes.data[0].id,
              medicineName: medRes.data[0].name,
            },
          ],
        }));
      }
    }
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreatePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.patientName || !formData.doctorName) return;

    const res = await api.createPrescription(formData);
    if (res.success && res.data) {
      setPrescriptions((prev) => [res.data, ...prev]);
      setIsModalOpen(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    const res = await api.updatePrescriptionStatus(id, status);
    if (res.success && res.data) {
      setPrescriptions((prev) => prev.map((p) => (p.id === id ? res.data : p)));
    }
  };

  const columns: Column<Prescription>[] = [
    {
      header: 'Rx Number & Date',
      accessor: 'prescriptionNumber',
      sortable: true,
      render: (p) => (
        <div>
          <span className="font-bold text-teal-800 font-mono">{p.prescriptionNumber}</span>
          <span className="text-[11px] text-slate-400 block">{formatDateTime(p.createdAt)}</span>
        </div>
      ),
    },
    {
      header: 'Patient Details',
      accessor: 'patientName',
      sortable: true,
      render: (p) => (
        <div>
          <span className="font-bold text-slate-900">{p.patientName}</span>
          <span className="text-xs text-slate-500 block">
            {p.patientGender}, {p.patientAge} yrs • {p.patientPhone || 'No phone'}
          </span>
        </div>
      ),
    },
    {
      header: 'Prescribing Physician',
      accessor: 'doctorName',
      render: (p) => (
        <div className="text-xs">
          <span className="font-semibold text-slate-800">{p.doctorName}</span>
          <span className="text-slate-500 block">{p.doctorClinic} ({p.doctorLicense || 'Verified'})</span>
        </div>
      ),
    },
    {
      header: 'Prescribed Regimen',
      render: (p) => (
        <div className="space-y-1 text-xs">
          {p.medicines.map((m, idx) => (
            <div key={idx} className="bg-slate-50 px-2 py-1 rounded border border-slate-100">
              <strong className="text-slate-900">{m.medicineName}</strong>
              <span className="text-slate-500 block text-[11px]">
                {m.dosage} • {m.frequency} • {m.duration} (Qty: {m.quantity})
              </span>
            </div>
          ))}
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (p) => {
        const variants: Record<string, any> = {
          PENDING: 'warning',
          VERIFIED: 'info',
          DISPENSED: 'success',
          CANCELLED: 'danger',
        };
        return <Badge variant={variants[p.status] || 'neutral'} size="sm">{p.status}</Badge>;
      },
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (p) => (
        <div className="flex items-center justify-end gap-1.5">
          {p.status === 'PENDING' && hasRole(['ADMIN', 'MANAGER', 'PHARMACIST']) && (
            <button
              type="button"
              onClick={() => handleUpdateStatus(p.id, 'VERIFIED')}
              className="px-2.5 py-1 text-xs font-bold bg-teal-50 text-teal-700 hover:bg-teal-100 rounded-md transition-colors"
            >
              Verify Rx
            </button>
          )}

          {p.status === 'VERIFIED' && onNavigateToPos && (
            <button
              type="button"
              onClick={onNavigateToPos}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white rounded-md transition-colors shadow-2xs"
            >
              <ShoppingCart className="w-3 h-3" />
              <span>Dispense at POS</span>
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
            Doctor Prescriptions & Clinical Dispensing
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Prescription verification, pharmacist sign-off, and direct counter fulfillment.
          </p>
        </div>

        {hasRole(['ADMIN', 'MANAGER', 'PHARMACIST']) && (
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Record Prescription</span>
          </button>
        )}
      </div>

      {/* Main Table */}
      <DataTable
        data={prescriptions}
        columns={columns}
        searchPlaceholder="Search prescriptions by patient name, doctor, Rx number, or diagnosis..."
        searchKeys={['prescriptionNumber', 'patientName', 'doctorName', 'diagnosis']}
        exportFileName="prescriptions_clinical_log"
        isLoading={isLoading}
      />

      {/* Record Prescription Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Record Clinical Doctor Prescription"
        maxWidth="2xl"
      >
        <form onSubmit={handleCreatePrescription} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Patient Full Name *</label>
              <input
                type="text"
                required
                value={formData.patientName}
                onChange={(e) => setFormData({ ...formData, patientName: e.target.value })}
                placeholder="e.g. Samuel Johnson"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Patient Contact Phone</label>
              <input
                type="text"
                value={formData.patientPhone}
                onChange={(e) => setFormData({ ...formData, patientPhone: e.target.value })}
                placeholder="e.g. +234 803 123 4567"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Age</label>
              <input
                type="number"
                value={formData.patientAge}
                onChange={(e) => setFormData({ ...formData, patientAge: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Gender</label>
              <select
                value={formData.patientGender}
                onChange={(e) => setFormData({ ...formData, patientGender: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 bg-white"
              >
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Clinical Diagnosis</label>
              <input
                type="text"
                value={formData.diagnosis}
                onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Prescribing Doctor *</label>
              <input
                type="text"
                required
                value={formData.doctorName}
                onChange={(e) => setFormData({ ...formData, doctorName: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Clinic / Hospital Name</label>
              <input
                type="text"
                value={formData.doctorClinic}
                onChange={(e) => setFormData({ ...formData, doctorClinic: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          {/* Medicines Section */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
              Prescribed Drug & Dosage
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={formData.medicines[0]?.medicineId}
                onChange={(e) => {
                  const m = medicines.find((med) => med.id === e.target.value);
                  setFormData({
                    ...formData,
                    medicines: [
                      {
                        ...formData.medicines[0],
                        medicineId: e.target.value,
                        medicineName: m?.name || '',
                      },
                    ],
                  });
                }}
                className="px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {medicines.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Dosage (e.g. 500mg)"
                value={formData.medicines[0]?.dosage}
                onChange={(e) => {
                  const copy = [...formData.medicines];
                  copy[0].dosage = e.target.value;
                  setFormData({ ...formData, medicines: copy });
                }}
                className="px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                placeholder="Frequency (e.g. TID)"
                value={formData.medicines[0]?.frequency}
                onChange={(e) => {
                  const copy = [...formData.medicines];
                  copy[0].frequency = e.target.value;
                  setFormData({ ...formData, medicines: copy });
                }}
                className="px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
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
              Save & Verify Prescription
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
