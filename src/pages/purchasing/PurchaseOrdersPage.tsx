import React, { useState, useEffect } from 'react';
import { Plus, Package, CheckCircle, Clock, Truck, FileText } from 'lucide-react';
import { PurchaseOrder, Supplier, Medicine } from '../../types';
import { api } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { DataTable, Column } from '../../components/common/DataTable';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { formatDateTime } from '../../config/appConfig';

export const PurchaseOrdersPage: React.FC = () => {
  const { hasRole } = useAuth();
  const { formatMoney } = useSettings();

  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // New PO Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    supplierId: '',
    expectedDeliveryDate: '',
    notes: 'Urgent stock replenishment',
    items: [
      {
        medicineId: '',
        medicineName: '',
        quantityOrdered: 50,
        unitCost: 1000,
        totalCost: 50000,
      },
    ],
  });

  // Receive PO Modal
  const [selectedOrder, setSelectedOrder] = useState<PurchaseOrder | null>(null);
  const [isReceiveModalOpen, setIsReceiveModalOpen] = useState(false);
  const [receivingBatches, setReceivingBatches] = useState<any[]>([]);

  const loadData = async () => {
    setIsLoading(true);
    const [orderRes, supRes, medRes] = await Promise.all([
      api.getPurchaseOrders(),
      api.getSuppliers(),
      api.getMedicines(),
    ]);

    if (orderRes.success && orderRes.data) setOrders(orderRes.data);
    if (supRes.success && supRes.data) {
      setSuppliers(supRes.data);
      if (supRes.data.length > 0 && !formData.supplierId) {
        setFormData((prev) => ({ ...prev, supplierId: supRes.data[0].id }));
      }
    }
    if (medRes.success && medRes.data) {
      setMedicines(medRes.data);
      if (medRes.data.length > 0 && !formData.items[0].medicineId) {
        setFormData((prev) => ({
          ...prev,
          items: [
            {
              medicineId: medRes.data[0].id,
              medicineName: medRes.data[0].name,
              quantityOrdered: 50,
              unitCost: medRes.data[0].purchasePrice,
              totalCost: 50 * medRes.data[0].purchasePrice,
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

  const handleOpenAdd = () => {
    const today = new Date();
    const nextWeek = new Date(today.setDate(today.getDate() + 7)).toISOString().split('T')[0];

    setFormData({
      supplierId: suppliers[0]?.id || '',
      expectedDeliveryDate: nextWeek,
      notes: 'Formulary reorder',
      items: [
        {
          medicineId: medicines[0]?.id || '',
          medicineName: medicines[0]?.name || '',
          quantityOrdered: 50,
          unitCost: medicines[0]?.purchasePrice || 1000,
          totalCost: 50 * (medicines[0]?.purchasePrice || 1000),
        },
      ],
    });
    setIsModalOpen(true);
  };

  const handleCreatePO = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.supplierId || formData.items.length === 0) return;

    const res = await api.createPurchaseOrder(formData);
    if (res.success && res.data) {
      setOrders((prev) => [res.data, ...prev]);
      setIsModalOpen(false);
    }
  };

  const handleOpenReceive = (order: PurchaseOrder) => {
    setSelectedOrder(order);
    const today = new Date();
    const defaultExpiry = new Date(today.setMonth(today.getMonth() + 24)).toISOString().split('T')[0];

    const initialBatches = order.items.map((item) => ({
      medicineId: item.medicineId,
      medicineName: item.medicineName,
      batchNumber: `LOT-${Date.now().toString().slice(-5)}`,
      quantityReceived: item.quantityOrdered,
      expiryDate: defaultExpiry,
      purchasePrice: item.unitCost,
      sellingPrice: (item.unitCost * 1.35).toFixed(2),
    }));

    setReceivingBatches(initialBatches);
    setIsReceiveModalOpen(true);
  };

  const handleConfirmReceive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    const res = await api.receivePurchaseOrder(selectedOrder.id, {
      receivedBatches: receivingBatches,
    });

    if (res.success && res.data) {
      setOrders((prev) => prev.map((o) => (o.id === selectedOrder.id ? res.data : o)));
      setIsReceiveModalOpen(false);
    }
  };

  const columns: Column<PurchaseOrder>[] = [
    {
      header: 'PO Number & Date',
      accessor: 'orderNumber',
      sortable: true,
      render: (po) => (
        <div>
          <span className="font-bold text-teal-800 font-mono">{po.orderNumber}</span>
          <span className="text-[11px] text-slate-400 block">{formatDateTime(po.createdAt)}</span>
        </div>
      ),
    },
    {
      header: 'Supplier Account',
      accessor: 'supplierName',
      sortable: true,
      render: (po) => <span className="font-bold text-slate-900">{po.supplierName}</span>,
    },
    {
      header: 'Items Ordered',
      render: (po) => (
        <div className="space-y-1 text-xs">
          {po.items.map((i, idx) => (
            <div key={idx} className="flex justify-between gap-4">
              <span>{i.medicineName}</span>
              <strong className="text-slate-900">{i.quantityOrdered} units</strong>
            </div>
          ))}
        </div>
      ),
    },
    {
      header: 'Total Order Value',
      accessor: 'totalCost',
      sortable: true,
      render: (po) => (
        <span className="font-bold text-sm text-slate-900">{formatMoney(po.totalCost)}</span>
      ),
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (po) => {
        const variants: Record<string, any> = {
          ORDERED: 'warning',
          RECEIVED: 'success',
          CANCELLED: 'danger',
        };
        return <Badge variant={variants[po.status] || 'neutral'} size="sm">{po.status}</Badge>;
      },
    },
    {
      header: 'Actions',
      className: 'text-right',
      render: (po) => (
        <div className="flex items-center justify-end gap-1.5">
          {po.status === 'ORDERED' && hasRole(['ADMIN', 'MANAGER', 'INVENTORY_MANAGER']) && (
            <button
              type="button"
              onClick={() => handleOpenReceive(po)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white rounded-lg transition-colors shadow-2xs"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              <span>Receive Stock</span>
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
            Purchase Orders & Stock Procurement
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create supplier orders, verify wholesale shipments, and inject received stock into active FEFO batches.
          </p>
        </div>

        {hasRole(['ADMIN', 'MANAGER', 'INVENTORY_MANAGER']) && (
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create Purchase Order</span>
          </button>
        )}
      </div>

      {/* Main Table */}
      <DataTable
        data={orders}
        columns={columns}
        searchPlaceholder="Search purchase orders by order number, supplier name, or item..."
        searchKeys={['orderNumber', 'supplierName', 'notes']}
        exportFileName="purchase_orders_procurement"
        isLoading={isLoading}
      />

      {/* Create PO Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create Wholesale Purchase Order"
        maxWidth="lg"
      >
        <form onSubmit={handleCreatePO} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Supplier *</label>
              <select
                value={formData.supplierId}
                onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Expected Delivery</label>
              <input
                type="date"
                value={formData.expectedDeliveryDate}
                onChange={(e) => setFormData({ ...formData, expectedDeliveryDate: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
              Order Item
            </label>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={formData.items[0]?.medicineId}
                onChange={(e) => {
                  const m = medicines.find((med) => med.id === e.target.value);
                  setFormData({
                    ...formData,
                    items: [
                      {
                        medicineId: e.target.value,
                        medicineName: m?.name || '',
                        quantityOrdered: formData.items[0]?.quantityOrdered || 50,
                        unitCost: m?.purchasePrice || 1000,
                        totalCost: (formData.items[0]?.quantityOrdered || 50) * (m?.purchasePrice || 1000),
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
                type="number"
                min="1"
                placeholder="Quantity"
                value={formData.items[0]?.quantityOrdered || ''}
                onChange={(e) => {
                  const qty = Number(e.target.value);
                  const copy = [...formData.items];
                  copy[0].quantityOrdered = qty;
                  copy[0].totalCost = qty * copy[0].unitCost;
                  setFormData({ ...formData, items: copy });
                }}
                className="px-2 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Unit Cost"
                value={formData.items[0]?.unitCost || ''}
                onChange={(e) => {
                  const cost = Number(e.target.value);
                  const copy = [...formData.items];
                  copy[0].unitCost = cost;
                  copy[0].totalCost = copy[0].quantityOrdered * cost;
                  setFormData({ ...formData, items: copy });
                }}
                className="px-2 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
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
              Issue Purchase Order
            </button>
          </div>
        </form>
      </Modal>

      {/* Receive Stock Modal */}
      {selectedOrder && (
        <Modal
          isOpen={isReceiveModalOpen}
          onClose={() => setIsReceiveModalOpen(false)}
          title={`Receive Shipment: PO #${selectedOrder.orderNumber}`}
          maxWidth="lg"
        >
          <form onSubmit={handleConfirmReceive} className="space-y-4">
            <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-xs text-teal-900">
              <p className="font-bold">Stock Receiving & FEFO Batch Injection</p>
              <p className="text-[11px] mt-0.5">
                Assign manufacturer Lot numbers and Expiration dates. Items will automatically become active in formulary inventory.
              </p>
            </div>

            {receivingBatches.map((batch, idx) => (
              <div key={idx} className="p-3.5 border border-slate-200 rounded-xl space-y-3 bg-slate-50/50">
                <h5 className="font-bold text-xs text-slate-900">{batch.medicineName}</h5>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500 block">Lot / Batch #</label>
                    <input
                      type="text"
                      required
                      value={batch.batchNumber}
                      onChange={(e) => {
                        const copy = [...receivingBatches];
                        copy[idx].batchNumber = e.target.value;
                        setReceivingBatches(copy);
                      }}
                      className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block">Qty Received</label>
                    <input
                      type="number"
                      required
                      value={batch.quantityReceived}
                      onChange={(e) => {
                        const copy = [...receivingBatches];
                        copy[idx].quantityReceived = Number(e.target.value);
                        setReceivingBatches(copy);
                      }}
                      className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block">Expiry Date</label>
                    <input
                      type="date"
                      required
                      value={batch.expiryDate}
                      onChange={(e) => {
                        const copy = [...receivingBatches];
                        copy[idx].expiryDate = e.target.value;
                        setReceivingBatches(copy);
                      }}
                      className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block">Retail Price</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={batch.sellingPrice}
                      onChange={(e) => {
                        const copy = [...receivingBatches];
                        copy[idx].sellingPrice = Number(e.target.value);
                        setReceivingBatches(copy);
                      }}
                      className="w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded bg-white"
                    />
                  </div>
                </div>
              </div>
            ))}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsReceiveModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-xs"
              >
                Accept Shipment & Restock Batches
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
