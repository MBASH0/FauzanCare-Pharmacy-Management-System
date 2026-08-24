import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Scan,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  CreditCard,
  Banknote,
  Building,
  UserCheck,
  AlertTriangle,
  Receipt,
  CheckCircle2,
  FileText,
  Percent,
} from 'lucide-react';
import { Medicine, Customer, Prescription, Sale, PaymentMethod } from '../../types';
import { api } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { Badge, getCategoryBadgeVariant } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { ReceiptModal } from '../../components/common/ReceiptModal';
import { BarcodeScannerModal } from '../../components/common/BarcodeScannerModal';

interface CartItem {
  medicine: Medicine;
  quantity: number;
  unitPrice: number;
  discount: number;
  total: number;
}

export const PosPage: React.FC = () => {
  const { user } = useAuth();
  const { settings, formatMoney } = useSettings();

  // Search & Catalog State
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [cart, setCart] = useState<CartItem[]>([]);
  
  // Customer & Prescription State
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [walkinName, setWalkinName] = useState('');
  const [walkinPhone, setWalkinPhone] = useState('');

  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [selectedPrescription, setSelectedPrescription] = useState<Prescription | null>(null);

  // Payment & Checkout State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [amountTendered, setAmountTendered] = useState<string>('');
  const [orderDiscountPercent, setOrderDiscountPercent] = useState<number>(0);
  const [notes, setNotes] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modals
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [completedSale, setCompletedSale] = useState<Sale | null>(null);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);

  // New Customer Inline Form
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Load Initial Data
  const loadData = async () => {
    const [medRes, custRes, rxRes] = await Promise.all([
      api.getMedicines({ status: 'ACTIVE' }),
      api.getCustomers(),
      api.getPrescriptions('VERIFIED'),
    ]);

    if (medRes.success && medRes.data) setMedicines(medRes.data);
    if (custRes.success && custRes.data) setCustomers(custRes.data);
    if (rxRes.success && rxRes.data) setPrescriptions(rxRes.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter Catalog
  const filteredMedicines = medicines.filter((m) => {
    if (!m) return false;
    const q = (searchQuery || '').toLowerCase().trim();
    const nameMatch = m.name ? m.name.toLowerCase().includes(q) : false;
    const genericMatch = m.genericName ? m.genericName.toLowerCase().includes(q) : false;
    const barcodeMatch = m.barcode ? String(m.barcode).includes(q) : false;
    const skuMatch = m.sku ? m.sku.toLowerCase().includes(q) : false;

    const matchesSearch = !q || nameMatch || genericMatch || barcodeMatch || skuMatch;
    const matchesCategory = selectedCategory === 'ALL' || m.categoryId === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = Array.from(new Set(medicines.map((m) => m?.categoryId).filter(Boolean)));

  // Cart Calculations
  const cartSubtotal = cart.reduce((sum, item) => sum + item.total, 0);
  const globalDiscountAmount = (cartSubtotal * (orderDiscountPercent || 0)) / 100;
  const taxableAmount = cartSubtotal - globalDiscountAmount;
  const taxAmount = (taxableAmount * settings.taxRate) / 100;
  const grandTotal = taxableAmount + taxAmount;
  const changeDue = Math.max(0, (Number(amountTendered) || 0) - grandTotal);

  // Add to cart
  const addToCart = (med: Medicine) => {
    if (med.currentQuantity <= 0) {
      alert(`Cannot add "${med.name}" to cart: Stock is currently 0.`);
      return;
    }

    setCart((prevCart) => {
      const existing = prevCart.find((item) => item.medicine.id === med.id);
      if (existing) {
        if (existing.quantity >= med.currentQuantity) {
          alert(`Cannot exceed available stock of ${med.currentQuantity} units.`);
          return prevCart;
        }
        return prevCart.map((item) =>
          item.medicine.id === med.id
            ? {
                ...item,
                quantity: item.quantity + 1,
                total: (item.quantity + 1) * item.unitPrice,
              }
            : item
        );
      } else {
        return [
          ...prevCart,
          {
            medicine: med,
            quantity: 1,
            unitPrice: med.sellingPrice,
            discount: 0,
            total: med.sellingPrice,
          },
        ];
      }
    });
  };

  const updateQuantity = (medicineId: string, newQty: number) => {
    if (newQty <= 0) {
      removeFromCart(medicineId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => {
        if (item.medicine.id === medicineId) {
          if (newQty > item.medicine.currentQuantity) {
            alert(`Stock limit reached (${item.medicine.currentQuantity} units available).`);
            return item;
          }
          return {
            ...item,
            quantity: newQty,
            total: newQty * item.unitPrice,
          };
        }
        return item;
      })
    );
  };

  const removeFromCart = (medicineId: string) => {
    setCart((prev) => prev.filter((item) => item.medicine.id !== medicineId));
  };

  const clearCart = () => {
    setCart([]);
    setSelectedCustomer(null);
    setSelectedPrescription(null);
    setWalkinName('');
    setWalkinPhone('');
    setOrderDiscountPercent(0);
    setAmountTendered('');
    setError(null);
  };

  // Open Checkout Modal
  const handleOpenCheckout = () => {
    if (cart.length === 0) return;

    // Check if any cart item requires prescription
    const rxRequiredItem = cart.find((i) => i.medicine.prescriptionRequired);
    if (rxRequiredItem && !selectedPrescription) {
      const confirmProceed = window.confirm(
        `Item "${rxRequiredItem.medicine.name}" requires a valid Doctor's Prescription.\nDo you wish to proceed under Pharmacist Supervised Dispensing?`
      );
      if (!confirmProceed) return;
    }

    setAmountTendered(grandTotal.toFixed(2));
    setError(null);
    setIsPaymentModalOpen(true);
  };

  // Submit Sale to Server
  const handleCompleteSale = async () => {
    setIsProcessing(true);
    setError(null);

    const salePayload = {
      customerId: selectedCustomer?.id,
      customerName: selectedCustomer?.fullName || walkinName || 'Walk-in Patient',
      customerPhone: selectedCustomer?.phone || walkinPhone,
      prescriptionId: selectedPrescription?.id,
      paymentMethod,
      amountPaid: Number(amountTendered) || grandTotal,
      notes,
      items: cart.map((item) => ({
        medicineId: item.medicine.id,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        discount: item.discount,
      })),
    };

    const res = await api.checkout(salePayload);
    setIsProcessing(false);

    if (res.success && res.data) {
      setCompletedSale(res.data);
      setIsPaymentModalOpen(false);
      setIsReceiptOpen(true);
      clearCart();
      loadData(); // refresh stock numbers
    } else {
      setError(res.error || 'Transaction failed. Please verify batch availability.');
    }
  };

  const handleCreateCustomer = async () => {
    if (!newCustName.trim()) return;
    const res = await api.createCustomer({
      fullName: newCustName,
      phone: newCustPhone,
    });
    if (res.success && res.data) {
      setCustomers((prev) => [...prev, res.data]);
      setSelectedCustomer(res.data);
      setNewCustName('');
      setNewCustPhone('');
      setIsCustomerModalOpen(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-6.5rem)]">
      {/* Left / Medicine Search & Catalog */}
      <div className="flex-1 flex flex-col bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        {/* Search Header Bar */}
        <div className="p-4 border-b border-slate-100 flex items-center gap-3 bg-slate-50/50">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Medicine name, Generic, SKU or Barcode..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsScannerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-xl transition-colors shrink-0 shadow-2xs"
          >
            <Scan className="w-4 h-4 text-teal-600" />
            <span>Scan</span>
          </button>
        </div>

        {/* Category Pills */}
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center gap-2 overflow-x-auto no-scrollbar bg-slate-50/50">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap transition-all ${
              selectedCategory === 'ALL'
                ? 'bg-linear-to-r from-emerald-600 to-teal-600 text-white shadow-xs shadow-emerald-200'
                : 'text-slate-600 bg-white border border-slate-200 hover:bg-slate-50'
            }`}
          >
            All Categories ({medicines.length})
          </button>
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap transition-all border ${
                  isSelected
                    ? 'bg-linear-to-r from-emerald-600 to-teal-600 text-white border-transparent shadow-xs shadow-emerald-200'
                    : 'bg-white text-slate-700 border-slate-200/90 hover:border-emerald-300 hover:bg-emerald-50/30'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Medicine Catalog Grid */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
          {filteredMedicines.map((med) => {
            const isOutOfStock = med.currentQuantity <= 0;
            const catVariant = getCategoryBadgeVariant(med.category);

            return (
              <div
                key={med.id}
                onClick={() => !isOutOfStock && addToCart(med)}
                className={`p-3.5 rounded-2xl border flex flex-col justify-between transition-all select-none ${
                  isOutOfStock
                    ? 'bg-slate-50/80 border-slate-200 opacity-60 cursor-not-allowed'
                    : 'bg-white border-slate-200/80 hover:border-emerald-400 hover:shadow-md hover:scale-[1.01] cursor-pointer'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-1 mb-1.5">
                    <Badge variant={catVariant} size="sm">
                      {med.dosageForm}
                    </Badge>
                    {med.prescriptionRequired && (
                      <span className="text-[10px] font-extrabold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded-md border border-rose-200">
                        Rx
                      </span>
                    )}
                  </div>
                  <h4 className="font-extrabold text-xs text-slate-900 line-clamp-1 leading-snug">{med.name}</h4>
                  <p className="text-[11px] text-slate-500 line-clamp-1">{med.genericName}</p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                  <span className="font-extrabold text-xs text-emerald-800">{formatMoney(med.sellingPrice)}</span>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                      isOutOfStock
                        ? 'text-rose-700 bg-rose-50'
                        : med.currentQuantity <= med.reorderLevel
                        ? 'text-amber-700 bg-amber-50'
                        : 'text-emerald-700 bg-emerald-50'
                    }`}
                  >
                    {isOutOfStock ? '0 Left' : `${med.currentQuantity} In Stock`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right / Cart & Checkout Panel */}
      <div className="w-full lg:w-96 flex flex-col bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden shrink-0">
        {/* Cart Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-teal-600" />
            <h3 className="font-bold text-sm text-slate-900">Current Cart ({cart.length})</h3>
          </div>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700"
            >
              Clear
            </button>
          )}
        </div>

        {/* Customer & Prescription Link */}
        <div className="p-3 border-b border-slate-100 bg-slate-50/30 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">Customer:</span>
            {selectedCustomer ? (
              <div className="flex items-center gap-1.5 font-bold text-slate-800">
                <span>{selectedCustomer.fullName}</span>
                <button
                  type="button"
                  onClick={() => setSelectedCustomer(null)}
                  className="text-slate-400 hover:text-rose-600"
                >
                  ×
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsCustomerModalOpen(true)}
                className="text-teal-600 font-semibold hover:underline"
              >
                + Attach Patient
              </button>
            )}
          </div>

          {/* Optional Prescription attachment */}
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">Prescription (Rx):</span>
            {selectedPrescription ? (
              <div className="flex items-center gap-1.5 font-bold text-teal-700">
                <span>{selectedPrescription.prescriptionNumber}</span>
                <button
                  type="button"
                  onClick={() => setSelectedPrescription(null)}
                  className="text-slate-400 hover:text-rose-600"
                >
                  ×
                </button>
              </div>
            ) : (
              <select
                value=""
                onChange={(e) => {
                  const rx = prescriptions.find((p) => p.id === e.target.value);
                  if (rx) setSelectedPrescription(rx);
                }}
                className="bg-transparent text-slate-600 font-medium text-[11px] focus:outline-none cursor-pointer"
              >
                <option value="">Link Rx (Optional)</option>
                {prescriptions.map((rx) => (
                  <option key={rx.id} value={rx.id}>
                    {rx.prescriptionNumber} - {rx.patientName}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Cart Item List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2 divide-y divide-slate-100">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center py-12 text-slate-400">
              <ShoppingCart className="w-8 h-8 stroke-1 text-slate-300 mb-2" />
              <p className="text-xs font-semibold">Cart is currently empty</p>
              <p className="text-[11px] text-slate-400">Select items from formulary to build ticket</p>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.medicine.id} className="pt-2 first:pt-0 space-y-1.5">
                <div className="flex items-start justify-between">
                  <div>
                    <h5 className="font-bold text-xs text-slate-900 leading-tight">
                      {item.medicine.name}
                    </h5>
                    <p className="text-[10px] text-slate-500">
                      {formatMoney(item.unitPrice)} each • Auto FEFO Batch
                    </p>
                  </div>
                  <span className="font-bold text-xs text-slate-900">
                    {formatMoney(item.total)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 bg-slate-100 rounded-lg p-0.5">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.medicine.id, item.quantity - 1)}
                      className="p-1 hover:bg-white rounded text-slate-700 transition-colors"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center font-bold text-xs">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.medicine.id, item.quantity + 1)}
                      className="p-1 hover:bg-white rounded text-slate-700 transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.medicine.id)}
                    className="p-1 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Calculation Totals Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/50 space-y-2 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>{formatMoney(cartSubtotal)}</span>
          </div>

          <div className="flex justify-between items-center text-slate-600">
            <div className="flex items-center gap-1">
              <span>Discount %</span>
              <input
                type="number"
                min="0"
                max="100"
                value={orderDiscountPercent || ''}
                onChange={(e) => setOrderDiscountPercent(Number(e.target.value))}
                placeholder="0"
                className="w-12 px-1.5 py-0.5 text-right border border-slate-200 rounded text-xs"
              />
            </div>
            <span className="text-emerald-700 font-medium">-{formatMoney(globalDiscountAmount)}</span>
          </div>

          <div className="flex justify-between text-slate-600">
            <span>VAT / Tax ({settings.taxRate}%)</span>
            <span>{formatMoney(taxAmount)}</span>
          </div>

          <div className="pt-2 border-t border-slate-200 flex justify-between items-center">
            <span className="font-bold text-sm text-slate-900">Total Payable</span>
            <span className="font-bold text-base text-teal-700">{formatMoney(grandTotal)}</span>
          </div>

          <button
            type="button"
            disabled={cart.length === 0}
            onClick={handleOpenCheckout}
            className="w-full py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white font-bold text-sm rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 mt-2"
          >
            <span>Proceed to Payment</span>
            <CreditCard className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Checkout & Payment Method Modal */}
      <Modal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        title="Checkout & Payment Processing"
        maxWidth="lg"
      >
        <div className="space-y-5">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-xs text-rose-700">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Amount Due Banner */}
          <div className="p-4 bg-teal-50 border border-teal-200 rounded-xl flex items-center justify-between">
            <div>
              <p className="text-xs text-teal-800 font-semibold">Total Amount Due</p>
              <p className="text-2xl font-bold text-teal-950">{formatMoney(grandTotal)}</p>
            </div>
            <div className="text-right text-xs text-teal-800">
              <p>{cart.length} line items</p>
              <p>{selectedCustomer?.fullName || walkinName || 'Walk-in Patient'}</p>
            </div>
          </div>

          {/* Payment Method Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Select Payment Method
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(
                [
                  { id: 'CASH', label: 'Cash', icon: Banknote, activeStyle: 'bg-emerald-600 text-white border-emerald-600 shadow-emerald-200' },
                  { id: 'CARD', label: 'Card / POS', icon: CreditCard, activeStyle: 'bg-sky-600 text-white border-sky-600 shadow-sky-200' },
                  { id: 'TRANSFER', label: 'Bank Transfer', icon: Building, activeStyle: 'bg-indigo-600 text-white border-indigo-600 shadow-indigo-200' },
                  { id: 'CREDIT', label: 'Customer Ledger', icon: UserCheck, activeStyle: 'bg-amber-600 text-white border-amber-600 shadow-amber-200' },
                ] as const
              ).map((pm) => {
                const Icon = pm.icon;
                const isSelected = paymentMethod === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id)}
                    className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all shadow-2xs ${
                      isSelected
                        ? `${pm.activeStyle} shadow-sm font-bold scale-[1.02]`
                        : 'bg-white text-slate-700 border-slate-200/90 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-xs font-bold">{pm.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cash Tendered & Change */}
          {paymentMethod === 'CASH' && (
            <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">Amount Tendered</label>
                <input
                  type="number"
                  step="0.01"
                  value={amountTendered}
                  onChange={(e) => setAmountTendered(e.target.value)}
                  className="w-full px-3 py-2 bg-white text-sm font-mono border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">Change Due</label>
                <div className="px-3 py-2 bg-slate-100 text-sm font-mono font-bold text-emerald-700 rounded-lg border border-slate-200">
                  {formatMoney(changeDue)}
                </div>
              </div>
            </div>
          )}

          {/* Customer Credit Warning */}
          {paymentMethod === 'CREDIT' && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
              <p className="font-bold">Debt / Credit Ledger Transaction</p>
              <p>
                Amount of {formatMoney(grandTotal)} will be charged directly to the outstanding credit balance of{' '}
                <strong>{selectedCustomer?.fullName || 'the customer'}</strong>.
              </p>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-600">Transaction Notes (Optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Dispensed with counselling..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
          </div>

          {/* Complete Button */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsPaymentModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Back to Ticket
            </button>
            <button
              type="button"
              disabled={isProcessing}
              onClick={handleCompleteSale}
              className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-2"
            >
              {isProcessing ? 'Processing Transaction...' : 'Confirm & Print Receipt'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Attach Customer Modal */}
      <Modal
        isOpen={isCustomerModalOpen}
        onClose={() => setIsCustomerModalOpen(false)}
        title="Select or Register Patient"
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="space-y-2 max-h-48 overflow-y-auto divide-y divide-slate-100">
            {customers.map((c) => (
              <div
                key={c.id}
                onClick={() => {
                  setSelectedCustomer(c);
                  setIsCustomerModalOpen(false);
                }}
                className="p-2.5 hover:bg-teal-50/50 rounded-lg cursor-pointer flex items-center justify-between text-xs transition-colors"
              >
                <div>
                  <p className="font-bold text-slate-900">{c.fullName}</p>
                  <p className="text-slate-500">{c.phone || 'No phone'}</p>
                </div>
                <span className="font-semibold text-slate-600">Balance: {formatMoney(c.outstandingBalance)}</span>
              </div>
            ))}
          </div>

          {/* Quick Add Patient */}
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <p className="text-xs font-bold text-slate-700">Or Quick Register New Patient</p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={newCustName}
                onChange={(e) => setNewCustName(e.target.value)}
                placeholder="Full Name"
                className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
              <input
                type="text"
                value={newCustPhone}
                onChange={(e) => setNewCustPhone(e.target.value)}
                placeholder="Phone Number"
                className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <button
              type="button"
              onClick={handleCreateCustomer}
              className="w-full py-1.5 bg-teal-600 text-white text-xs font-bold rounded-lg hover:bg-teal-700 transition-colors"
            >
              Save & Attach
            </button>
          </div>
        </div>
      </Modal>

      {/* Barcode Scanner Modal */}
      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onMedicineScanned={(scannedMed) => {
          addToCart(scannedMed);
        }}
      />

      {/* Completed Receipt Modal */}
      <ReceiptModal
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        sale={completedSale}
      />
    </div>
  );
};
