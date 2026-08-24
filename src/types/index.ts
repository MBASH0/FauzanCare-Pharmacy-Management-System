export type Role = 'ADMIN' | 'MANAGER' | 'PHARMACIST' | 'CASHIER' | 'INVENTORY_MANAGER';
export type UserRole = Role;
export type MedicineCategory = string;

export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

export interface User {
  id: string;
  fullName: string;
  username: string;
  email: string;
  role: Role;
  phone?: string;
  status?: UserStatus;
  isActive?: boolean;
  lastLogin?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
}

export interface Manufacturer {
  id: string;
  name: string;
  country?: string;
  contactEmail?: string;
  contactPhone?: string;
  createdAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  companyName?: string;
  phone: string;
  email?: string;
  address?: string;
  contactPerson?: string;
  taxNumber?: string;
  outstandingBalance?: number;
  outstandingPayable?: number;
  totalPurchases?: number;
  status?: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt?: string;
}

export type DosageForm = 
  | 'Tablet' 
  | 'Capsule' 
  | 'Syrup' 
  | 'Suspension' 
  | 'Injection' 
  | 'Ointment' 
  | 'Cream' 
  | 'Gel' 
  | 'Drops' 
  | 'Inhaler' 
  | 'Infusion' 
  | 'Powder';

export type MedicineStatus = 'ACTIVE' | 'DISCONTINUED' | 'OUT_OF_STOCK';

export interface Medicine {
  id: string;
  name: string;
  genericName: string;
  brandName?: string;
  categoryId: string;
  categoryName?: string;
  dosageForm: DosageForm;
  strength: string; // e.g. "500mg", "10ml", "250mg/5ml"
  manufacturerId?: string;
  manufacturerName?: string;
  manufacturer?: string;
  supplierId?: string;
  supplierName?: string;
  barcode: string;
  sku: string;
  shelfLocation?: string;
  description?: string;
  notes?: string;
  purchasePrice: number;
  sellingPrice: number;
  taxRate?: number; // percentage, e.g. 7.5
  reorderLevel: number;
  currentQuantity: number;
  prescriptionRequired: boolean;
  imageUrl?: string;
  status?: MedicineStatus;
  createdAt: string;
  updatedAt?: string;
  // Computed batch info
  activeBatchesCount?: number;
  nearestExpiryDate?: string;
}

export type BatchStatus = 'ACTIVE' | 'DEPLETED' | 'EXPIRED' | 'QUARANTINED';

export interface Batch {
  id: string;
  batchNumber: string;
  medicineId: string;
  medicineName?: string;
  supplierId?: string;
  supplierName?: string;
  purchaseOrderId?: string;
  manufacturingDate?: string;
  expiryDate: string;
  purchasePrice: number;
  sellingPrice: number;
  initialQuantity?: number;
  quantityReceived?: number;
  quantityRemaining: number;
  shelfLocation?: string;
  status: BatchStatus;
  createdAt: string;
  updatedAt?: string;
  daysToExpiry?: number;
}

export type TransactionType = 
  | 'PURCHASE_RECEIPT' 
  | 'SALE_DISPATCH' 
  | 'SALE_RETURN' 
  | 'DAMAGED_DISCARD' 
  | 'EXPIRED_DISCARD' 
  | 'STOCK_ADJUSTMENT_ADD' 
  | 'STOCK_ADJUSTMENT_SUBTRACT'
  | 'SALE'
  | 'DAMAGE'
  | 'EXPIRED'
  | 'MANUAL_ADJUSTMENT'
  | 'INITIAL_STOCK';

export interface InventoryTransaction {
  id: string;
  medicineId: string;
  medicineName?: string;
  batchId?: string;
  batchNumber?: string;
  transactionType?: TransactionType;
  type?: string;
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  referenceId?: string; // Sale ID, PO ID, Return ID, or Adjustment Ref
  notes?: string;
  reason?: string;
  userId?: string;
  userName?: string;
  actorName?: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  allergies?: string[];
  creditLimit?: number;
  outstandingBalance: number;
  loyaltyPoints?: number;
  totalPurchases?: number;
  lastPurchaseDate?: string;
  createdAt: string;
  updatedAt?: string;
}

export type PrescriptionStatus = 'PENDING' | 'VERIFIED' | 'PARTIALLY_FULFILLED' | 'FULFILLED' | 'DISPENSED' | 'CANCELLED';

export interface PrescriptionItem {
  id?: string;
  prescriptionId?: string;
  medicineId: string;
  medicineName?: string;
  dosage: string;
  frequency: string;
  duration: string;
  quantity?: number;
  quantityPrescribed?: number;
  quantityDispensed?: number;
  instructions?: string;
}

export interface Prescription {
  id: string;
  prescriptionNumber: string;
  customerId?: string;
  patientName: string;
  patientContact?: string;
  patientPhone?: string;
  patientAge?: number;
  patientGender?: string;
  doctorName: string;
  doctorLicenseNumber?: string;
  doctorLicense?: string;
  hospitalClinic?: string;
  doctorClinic?: string;
  diagnosis?: string;
  prescriptionDate?: string;
  status: PrescriptionStatus;
  pharmacistId?: string;
  pharmacistName?: string;
  notes?: string;
  items?: PrescriptionItem[];
  medicines?: PrescriptionItem[];
  createdAt: string;
  updatedAt?: string;
}

export type PaymentMethod = 'CASH' | 'CARD' | 'BANK_TRANSFER' | 'POS' | 'CREDIT' | 'SPLIT';
export type PaymentStatus = 'PAID' | 'PARTIAL' | 'CREDIT' | 'REFUNDED';

export interface SaleItem {
  id: string;
  saleId?: string;
  medicineId: string;
  medicineName: string;
  genericName?: string;
  batchId: string;
  batchNumber: string;
  expiryDate?: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
  discountAmount: number;
  taxAmount: number;
  totalPrice: number;
}

export interface Sale {
  id: string;
  receiptNumber: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  prescriptionId?: string;
  prescriptionNumber?: string;
  cashierId: string;
  cashierName: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  amountPaid: number;
  changeAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  items: SaleItem[];
  notes?: string;
  createdAt: string;
}

export interface ReturnItem {
  id?: string;
  returnId?: string;
  saleItemId?: string;
  medicineId: string;
  medicineName?: string;
  batchId?: string;
  batchNumber?: string;
  quantity?: number;
  quantityReturned?: number;
  unitPrice?: number;
  unitRefundPrice?: number;
  totalRefundAmount?: number;
}

export interface SaleReturn {
  id: string;
  returnNumber: string;
  originalSaleId: string;
  originalReceiptNumber?: string;
  customerId?: string;
  customerName?: string;
  processedBy: string;
  processorName?: string;
  totalRefundAmount: number;
  refundMethod: 'CASH' | 'BANK_TRANSFER' | 'STORE_CREDIT' | string;
  reason: string;
  restockStatus: 'RESTOCKED' | 'DISCARDED_DAMAGED' | 'QUARANTINED' | string;
  items: ReturnItem[];
  createdAt: string;
}

export type PurchaseOrderStatus = 
  | 'DRAFT' 
  | 'SUBMITTED' 
  | 'ORDERED'
  | 'APPROVED' 
  | 'PARTIALLY_RECEIVED' 
  | 'RECEIVED' 
  | 'CANCELLED';

export interface PurchaseItem {
  id?: string;
  purchaseOrderId?: string;
  medicineId: string;
  medicineName: string;
  quantityOrdered: number;
  quantityReceived?: number;
  unitPurchasePrice?: number;
  unitCost?: number;
  totalPrice?: number;
  totalCost?: number;
  batchNumber?: string;
  expiryDate?: string;
}

export interface PurchaseOrder {
  id: string;
  poNumber?: string;
  orderNumber?: string;
  supplierId: string;
  supplierName?: string;
  createdBy?: string;
  creatorName?: string;
  approvedBy?: string;
  approverName?: string;
  status: PurchaseOrderStatus;
  subtotal?: number;
  taxAmount?: number;
  totalAmount?: number;
  totalCost?: number;
  amountPaid?: number;
  expectedDeliveryDate?: string;
  receivedDate?: string;
  notes?: string;
  items: PurchaseItem[];
  createdAt: string;
  updatedAt?: string;
}

export type PaymentType = 'CUSTOMER_RECEIPT' | 'SUPPLIER_PAYMENT' | 'EXPENSE_PAYMENT' | 'SALE_PAYMENT';

export interface Payment {
  id: string;
  paymentNumber: string;
  type: PaymentType;
  referenceId?: string;
  customerId?: string;
  customerName?: string;
  supplierId?: string;
  supplierName?: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentDate: string;
  processedBy?: string;
  processorName?: string;
  notes?: string;
}

export interface Expense {
  id: string;
  expenseNumber?: string;
  category: string; // Rent, Utilities, Salaries, Logistics, Maintenance, Licensing, Miscellaneous
  title: string;
  amount: number;
  expenseDate: string;
  paymentMethod: string;
  paidTo?: string;
  recordedBy?: string;
  recorderName?: string;
  receiptUrl?: string;
  notes?: string;
  createdAt?: string;
}

export type NotificationSeverity = 'INFO' | 'WARNING' | 'CRITICAL' | 'SUCCESS';
export type NotificationType = 
  | 'LOW_STOCK' 
  | 'EXPIRED_MEDICINE' 
  | 'EXPIRY_ALERT'
  | 'EXPIRING_SOON' 
  | 'PENDING_PRESCRIPTION' 
  | 'PENDING_PO' 
  | 'SUPPLIER_PAYMENT_DUE' 
  | 'CUSTOMER_PAYMENT_OVERDUE' 
  | 'OVERDUE_DEBT'
  | 'SYSTEM'
  | 'SYSTEM_ALERT';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  severity?: NotificationSeverity;
  isRead?: boolean;
  read?: boolean;
  targetRole?: Role | 'ALL';
  referenceLink?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId?: string;
  userName: string;
  userRole?: Role | string;
  action: string;
  entityType: string;
  entityId?: string;
  previousValue?: any;
  newValue?: any;
  details?: any;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

export interface SystemSettings {
  appName: string;
  pharmacyName: string;
  pharmacyAddress: string;
  pharmacyPhone: string;
  pharmacyEmail: string;
  currencySymbol: string;
  currencyCode: string;
  taxRate: number;
  expiryAlertDays: number;
  receiptFooter: string;
  reorderAlertsEnabled: boolean;
}

export interface DashboardMetrics {
  totalSalesToday: number;
  totalSalesWeek: number;
  totalSalesMonth: number;
  totalSalesYear: number;
  grossProfitMonth: number;
  netProfitMonth: number;
  totalMedicinesCount: number;
  totalInventoryValue: number;
  lowStockCount: number;
  expiredCount: number;
  expiringSoonCount: number;
  totalCustomersCount: number;
  pendingPrescriptionsCount: number;
  outstandingCustomerReceivables: number;
  outstandingSupplierPayables: number;
  salesByDay: { date: string; sales: number; profit: number; transactions: number }[];
  salesByPaymentMethod: { method: string; total: number; count: number }[];
  topSellingMedicines: { id: string; name: string; quantitySold: number; revenue: number }[];
  recentTransactions: Sale[];
  recentPrescriptions: Prescription[];
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  timestamp?: string;
}
