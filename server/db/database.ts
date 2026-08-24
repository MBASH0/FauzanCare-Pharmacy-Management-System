import { 
  User, Category, Manufacturer, Supplier, Medicine, Batch, 
  Customer, Prescription, Sale, SaleItem, SaleReturn, ReturnItem,
  PurchaseOrder, PurchaseItem, Payment, Expense, Notification, 
  AuditLog, SystemSettings, DashboardMetrics, Role, InventoryTransaction
} from '../../src/types';
import { 
  initialUsers, initialCategories, initialManufacturers, initialSuppliers, 
  initialMedicines, initialBatches, initialCustomers, initialPrescriptions, 
  initialSales, initialPurchaseOrders, initialExpenses, initialAuditLogs 
} from './initialData';
import { defaultSettings } from '../../src/config/appConfig';

class PharmacyDatabase {
  private users: (User & { passwordHash: string })[] = [];
  private categories: Category[] = [];
  private manufacturers: Manufacturer[] = [];
  private suppliers: Supplier[] = [];
  private medicines: Medicine[] = [];
  private batches: Batch[] = [];
  private inventoryTransactions: InventoryTransaction[] = [];
  private customers: Customer[] = [];
  private prescriptions: Prescription[] = [];
  private sales: Sale[] = [];
  private returns: SaleReturn[] = [];
  private purchaseOrders: PurchaseOrder[] = [];
  private payments: Payment[] = [];
  private expenses: Expense[] = [];
  private notifications: Notification[] = [];
  private auditLogs: AuditLog[] = [];
  private settings: SystemSettings = { ...defaultSettings };

  constructor() {
    this.seed();
  }

  public seed() {
    this.users = JSON.parse(JSON.stringify(initialUsers));
    this.categories = JSON.parse(JSON.stringify(initialCategories));
    this.manufacturers = JSON.parse(JSON.stringify(initialManufacturers));
    this.suppliers = JSON.parse(JSON.stringify(initialSuppliers));
    this.medicines = JSON.parse(JSON.stringify(initialMedicines));
    this.batches = JSON.parse(JSON.stringify(initialBatches));
    this.customers = JSON.parse(JSON.stringify(initialCustomers));
    this.prescriptions = JSON.parse(JSON.stringify(initialPrescriptions));
    this.sales = JSON.parse(JSON.stringify(initialSales));
    this.purchaseOrders = JSON.parse(JSON.stringify(initialPurchaseOrders));
    this.expenses = JSON.parse(JSON.stringify(initialExpenses));
    this.auditLogs = JSON.parse(JSON.stringify(initialAuditLogs));
    this.settings = { ...defaultSettings };
    this.returns = [];
    this.payments = [];
    this.inventoryTransactions = [];

    // Recalculate medicine quantities from batches & check alerts
    this.refreshStockQuantities();
    this.generateSystemNotifications();
  }

  public refreshStockQuantities() {
    const today = new Date().toISOString().split('T')[0];
    this.medicines.forEach(med => {
      // Valid active batches with remaining qty
      const activeBatches = this.batches.filter(b => b.medicineId === med.id && b.quantityRemaining > 0 && b.expiryDate >= today);
      med.currentQuantity = activeBatches.reduce((sum, b) => sum + b.quantityRemaining, 0);
      med.activeBatchesCount = activeBatches.length;
      
      const sorted = [...activeBatches].sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
      med.nearestExpiryDate = sorted[0]?.expiryDate || undefined;
      
      if (med.currentQuantity === 0) {
        med.status = 'OUT_OF_STOCK';
      } else if (med.status === 'OUT_OF_STOCK') {
        med.status = 'ACTIVE';
      }
    });
  }

  // =================== USERS & AUTH ===================
  public getUsers() {
    return this.users.map(({ passwordHash, ...user }) => user);
  }

  public getUserById(id: string) {
    const u = this.users.find(x => x.id === id);
    if (!u) return null;
    const { passwordHash, ...user } = u;
    return user;
  }

  public getUserByUsername(username: string) {
    return this.users.find(x => x.username.toLowerCase() === username.toLowerCase() || x.email.toLowerCase() === username.toLowerCase()) || null;
  }

  public createUser(user: User & { passwordHash: string }) {
    this.users.push(user);
    this.logAudit({
      userName: 'System Admin',
      userRole: 'ADMIN',
      action: 'USER_CREATED',
      entityType: 'USER',
      entityId: user.id,
      newValue: { username: user.username, role: user.role, email: user.email },
    });
    return this.getUserById(user.id);
  }

  public updateUser(id: string, updates: Partial<User & { passwordHash?: string }>) {
    const idx = this.users.findIndex(x => x.id === id);
    if (idx === -1) return null;
    const old = { ...this.users[idx] };
    this.users[idx] = { ...this.users[idx], ...updates, updatedAt: new Date().toISOString() };
    this.logAudit({
      userName: 'System Admin',
      userRole: 'ADMIN',
      action: 'USER_UPDATED',
      entityType: 'USER',
      entityId: id,
      previousValue: { username: old.username, role: old.role, status: old.status },
      newValue: { username: this.users[idx].username, role: this.users[idx].role, status: this.users[idx].status },
    });
    return this.getUserById(id);
  }

  public updateLastLogin(id: string) {
    const u = this.users.find(x => x.id === id);
    if (u) {
      u.lastLogin = new Date().toISOString();
    }
  }

  // =================== MEDICINES & BATCHES ===================
  public getMedicines(params?: { search?: string; categoryId?: string; status?: string; prescriptionRequired?: boolean }) {
    this.refreshStockQuantities();
    let list = [...this.medicines];

    if (params?.search) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(m => 
        m.name.toLowerCase().includes(q) ||
        m.genericName.toLowerCase().includes(q) ||
        (m.brandName && m.brandName.toLowerCase().includes(q)) ||
        m.barcode.toLowerCase().includes(q) ||
        m.sku.toLowerCase().includes(q)
      );
    }

    if (params?.categoryId) {
      list = list.filter(m => m.categoryId === params.categoryId);
    }

    if (params?.status) {
      list = list.filter(m => m.status === params.status);
    }

    if (typeof params?.prescriptionRequired === 'boolean') {
      list = list.filter(m => m.prescriptionRequired === params.prescriptionRequired);
    }

    return list;
  }

  public getMedicineById(id: string) {
    this.refreshStockQuantities();
    return this.medicines.find(m => m.id === id) || null;
  }

  public getMedicineByBarcode(barcode: string) {
    this.refreshStockQuantities();
    const clean = barcode.trim();
    return this.medicines.find(m => m.barcode === clean || m.sku === clean) || null;
  }

  public createMedicine(med: Omit<Medicine, 'id' | 'createdAt' | 'currentQuantity'>, actor?: { name: string; role: Role }) {
    const id = `med_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const category = this.categories.find(c => c.id === med.categoryId);
    const manufacturer = this.manufacturers.find(m => m.id === med.manufacturerId);
    const supplier = this.suppliers.find(s => s.id === med.supplierId);

    const newMed: Medicine = {
      ...med,
      id,
      categoryName: category?.name,
      manufacturerName: manufacturer?.name,
      supplierName: supplier?.name,
      currentQuantity: 0,
      createdAt: new Date().toISOString(),
    };

    this.medicines.push(newMed);
    this.logAudit({
      userName: actor?.name || 'System User',
      userRole: actor?.role || 'ADMIN',
      action: 'MEDICINE_CREATED',
      entityType: 'MEDICINE',
      entityId: id,
      newValue: { name: newMed.name, sku: newMed.sku, sellingPrice: newMed.sellingPrice },
    });

    return newMed;
  }

  public updateMedicine(id: string, updates: Partial<Medicine>, actor?: { name: string; role: Role }) {
    const idx = this.medicines.findIndex(m => m.id === id);
    if (idx === -1) return null;
    const old = { ...this.medicines[idx] };

    if (updates.categoryId) {
      updates.categoryName = this.categories.find(c => c.id === updates.categoryId)?.name;
    }
    if (updates.manufacturerId) {
      updates.manufacturerName = this.manufacturers.find(m => m.id === updates.manufacturerId)?.name;
    }
    if (updates.supplierId) {
      updates.supplierName = this.suppliers.find(s => s.id === updates.supplierId)?.name;
    }

    this.medicines[idx] = {
      ...this.medicines[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    this.logAudit({
      userName: actor?.name || 'System User',
      userRole: actor?.role || 'ADMIN',
      action: 'MEDICINE_UPDATED',
      entityType: 'MEDICINE',
      entityId: id,
      previousValue: { name: old.name, price: old.sellingPrice, status: old.status },
      newValue: { name: this.medicines[idx].name, price: this.medicines[idx].sellingPrice, status: this.medicines[idx].status },
    });

    this.refreshStockQuantities();
    return this.medicines[idx];
  }

  public getBatches(medicineId?: string) {
    const today = new Date().toISOString().split('T')[0];
    const alertDate = new Date();
    alertDate.setDate(alertDate.getDate() + this.settings.expiryAlertDays);
    const alertDateStr = alertDate.toISOString().split('T')[0];

    let list = this.batches.map(b => {
      const days = Math.round((new Date(b.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
      let status = b.status;
      if (b.quantityRemaining <= 0) {
        status = 'DEPLETED';
      } else if (b.expiryDate < today) {
        status = 'EXPIRED';
      }
      return {
        ...b,
        status,
        daysToExpiry: days,
      };
    });

    if (medicineId) {
      list = list.filter(b => b.medicineId === medicineId);
    }

    // Sort by FEFO: soonest expiry first
    return list.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  }

  public createBatch(batchData: Omit<Batch, 'id' | 'createdAt' | 'status'>, actor?: { name: string; role: Role }) {
    const id = `bat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const med = this.medicines.find(m => m.id === batchData.medicineId);
    const supplier = this.suppliers.find(s => s.id === batchData.supplierId);

    const newBatch: Batch = {
      ...batchData,
      id,
      medicineName: med?.name,
      supplierName: supplier?.name,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };

    this.batches.push(newBatch);

    // Record inventory transaction
    const prevQty = med?.currentQuantity || 0;
    this.refreshStockQuantities();
    const newQty = med?.currentQuantity || (prevQty + newBatch.quantityRemaining);

    this.recordInventoryTx({
      medicineId: batchData.medicineId,
      medicineName: med?.name,
      batchId: id,
      batchNumber: batchData.batchNumber,
      transactionType: 'PURCHASE_RECEIPT',
      quantity: batchData.quantityReceived,
      previousQuantity: prevQty,
      newQuantity: newQty,
      referenceId: batchData.purchaseOrderId || 'DIRECT_INTAKE',
      notes: `Batch intake ${batchData.batchNumber} (Expires: ${batchData.expiryDate})`,
      userName: actor?.name,
    });

    this.logAudit({
      userName: actor?.name || 'System User',
      userRole: actor?.role || 'INVENTORY_MANAGER',
      action: 'BATCH_CREATED',
      entityType: 'BATCH',
      entityId: id,
      newValue: { batchNumber: newBatch.batchNumber, qty: newBatch.quantityReceived, expiry: newBatch.expiryDate },
    });

    this.generateSystemNotifications();
    return newBatch;
  }

  public adjustStock(params: {
    medicineId: string;
    batchId?: string;
    adjustmentType: 'ADD' | 'SUBTRACT' | 'DAMAGE' | 'EXPIRED';
    quantity: number;
    reason: string;
    actor?: { name: string; role: Role; id?: string };
  }) {
    const med = this.medicines.find(m => m.id === params.medicineId);
    if (!med) throw new Error('Medicine not found');

    const prevQty = med.currentQuantity;
    let targetBatch = params.batchId ? this.batches.find(b => b.id === params.batchId) : null;

    if (!targetBatch) {
      // Pick first active batch
      targetBatch = this.batches.find(b => b.medicineId === params.medicineId && b.quantityRemaining > 0);
    }

    if (!targetBatch && params.adjustmentType !== 'ADD') {
      throw new Error('No available batch found for subtraction');
    }

    if (params.adjustmentType === 'ADD') {
      if (targetBatch) {
        targetBatch.quantityRemaining += params.quantity;
      } else {
        // Create new adjustment batch
        const futureExp = new Date();
        futureExp.setFullYear(futureExp.getFullYear() + 2);
        this.createBatch({
          batchNumber: `ADJ-${Date.now().toString().slice(-6)}`,
          medicineId: params.medicineId,
          expiryDate: futureExp.toISOString().split('T')[0],
          purchasePrice: med.purchasePrice,
          sellingPrice: med.sellingPrice,
          quantityReceived: params.quantity,
          quantityRemaining: params.quantity,
        }, params.actor);
      }
    } else {
      if (targetBatch && targetBatch.quantityRemaining < params.quantity) {
        throw new Error(`Cannot subtract ${params.quantity}. Batch only has ${targetBatch.quantityRemaining} units.`);
      }
      if (targetBatch) {
        targetBatch.quantityRemaining -= params.quantity;
        if (targetBatch.quantityRemaining === 0) {
          targetBatch.status = 'DEPLETED';
        }
      }
    }

    this.refreshStockQuantities();
    const newQty = med.currentQuantity;

    let txType: InventoryTransaction['transactionType'] = 'STOCK_ADJUSTMENT_ADD';
    if (params.adjustmentType === 'SUBTRACT') txType = 'STOCK_ADJUSTMENT_SUBTRACT';
    if (params.adjustmentType === 'DAMAGE') txType = 'DAMAGED_DISCARD';
    if (params.adjustmentType === 'EXPIRED') txType = 'EXPIRED_DISCARD';

    this.recordInventoryTx({
      medicineId: med.id,
      medicineName: med.name,
      batchId: targetBatch?.id,
      batchNumber: targetBatch?.batchNumber,
      transactionType: txType,
      quantity: params.quantity,
      previousQuantity: prevQty,
      newQuantity: newQty,
      notes: params.reason,
      userName: params.actor?.name,
      userId: params.actor?.id,
    });

    this.logAudit({
      userName: params.actor?.name || 'Inventory Manager',
      userRole: params.actor?.role || 'INVENTORY_MANAGER',
      action: `STOCK_ADJUSTMENT_${params.adjustmentType}`,
      entityType: 'MEDICINE',
      entityId: med.id,
      previousValue: { quantity: prevQty },
      newValue: { quantity: newQty, reason: params.reason },
    });

    return { medicine: med, batch: targetBatch, previousQuantity: prevQty, newQuantity: newQty };
  }

  // =================== ATOMIC POS & FEFO TRANSACTION ===================
  public executeSaleTransaction(saleData: {
    customerId?: string;
    customerName?: string;
    customerPhone?: string;
    prescriptionId?: string;
    cashierId: string;
    cashierName: string;
    items: { medicineId: string; quantity: number; discountAmount?: number }[];
    paymentMethod: Sale['paymentMethod'];
    amountPaid: number;
    notes?: string;
  }): Sale {
    const today = new Date().toISOString().split('T')[0];
    const receiptNumber = `REC-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}${String(new Date().getDate()).padStart(2, '0')}-${String(this.sales.length + 1).padStart(3, '0')}`;
    
    const fulfilledSaleItems: SaleItem[] = [];
    let subtotal = 0;
    let totalDiscount = 0;
    let totalTax = 0;

    // STEP 1: VALIDATE INVENTORY AND FEFO ALLOCATION
    for (const item of saleData.items) {
      const med = this.medicines.find(m => m.id === item.medicineId);
      if (!med) throw new Error(`Medicine ${item.medicineId} not found`);

      if (med.status !== 'ACTIVE' || med.currentQuantity < item.quantity) {
        throw new Error(`Insufficient stock for ${med.name}. Requested: ${item.quantity}, Available: ${med.currentQuantity}`);
      }

      // Find valid non-expired batches for this medicine ordered by expiryDate ASC (FEFO)
      const validBatches = this.batches
        .filter(b => b.medicineId === med.id && b.quantityRemaining > 0 && b.expiryDate >= today)
        .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

      const totalBatchQty = validBatches.reduce((sum, b) => sum + b.quantityRemaining, 0);
      if (totalBatchQty < item.quantity) {
        throw new Error(`Cannot fulfill ${med.name}. Only ${totalBatchQty} non-expired units available across valid batches.`);
      }

      let remainingToDeduct = item.quantity;
      for (const batch of validBatches) {
        if (remainingToDeduct <= 0) break;

        const deductFromBatch = Math.min(batch.quantityRemaining, remainingToDeduct);
        const itemSubtotal = deductFromBatch * med.sellingPrice;
        const itemDiscount = ((item.discountAmount || 0) * (deductFromBatch / item.quantity));
        const taxableAmount = Math.max(0, itemSubtotal - itemDiscount);
        const itemTax = (taxableAmount * (med.taxRate || 0)) / 100;
        const itemTotal = taxableAmount + itemTax;

        fulfilledSaleItems.push({
          id: `si_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          medicineId: med.id,
          medicineName: med.name,
          genericName: med.genericName,
          batchId: batch.id,
          batchNumber: batch.batchNumber,
          expiryDate: batch.expiryDate,
          quantity: deductFromBatch,
          unitPrice: med.sellingPrice,
          unitCost: batch.purchasePrice,
          discountAmount: itemDiscount,
          taxAmount: itemTax,
          totalPrice: itemTotal,
        });

        subtotal += itemSubtotal;
        totalDiscount += itemDiscount;
        totalTax += itemTax;

        // Atomic batch deduction
        batch.quantityRemaining -= deductFromBatch;
        if (batch.quantityRemaining === 0) {
          batch.status = 'DEPLETED';
        }

        // Record inventory movement
        const prevMedQty = med.currentQuantity;
        med.currentQuantity -= deductFromBatch;

        this.recordInventoryTx({
          medicineId: med.id,
          medicineName: med.name,
          batchId: batch.id,
          batchNumber: batch.batchNumber,
          transactionType: 'SALE_DISPATCH',
          quantity: deductFromBatch,
          previousQuantity: prevMedQty,
          newQuantity: med.currentQuantity,
          referenceId: receiptNumber,
          userName: saleData.cashierName,
        });

        remainingToDeduct -= deductFromBatch;
      }
    }

    const totalAmount = subtotal - totalDiscount + totalTax;
    const changeAmount = Math.max(0, saleData.amountPaid - totalAmount);
    const paymentStatus: Sale['paymentStatus'] = saleData.paymentMethod === 'CREDIT' ? 'CREDIT' : (saleData.amountPaid >= totalAmount ? 'PAID' : 'PARTIAL');

    const newSale: Sale = {
      id: `sale_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      receiptNumber,
      customerId: saleData.customerId,
      customerName: saleData.customerName,
      customerPhone: saleData.customerPhone,
      prescriptionId: saleData.prescriptionId,
      cashierId: saleData.cashierId,
      cashierName: saleData.cashierName,
      subtotal,
      discountAmount: totalDiscount,
      taxAmount: totalTax,
      totalAmount,
      amountPaid: saleData.amountPaid,
      changeAmount,
      paymentMethod: saleData.paymentMethod,
      paymentStatus,
      items: fulfilledSaleItems,
      notes: saleData.notes,
      createdAt: new Date().toISOString(),
    };

    this.sales.unshift(newSale);

    // Update Customer Balance if credit or loyalty points
    if (saleData.customerId) {
      const customer = this.customers.find(c => c.id === saleData.customerId);
      if (customer) {
        if (saleData.paymentMethod === 'CREDIT') {
          customer.outstandingBalance += totalAmount;
        } else if (saleData.amountPaid < totalAmount) {
          customer.outstandingBalance += (totalAmount - saleData.amountPaid);
        }
        customer.totalPurchases = (customer.totalPurchases || 0) + totalAmount;
        customer.loyaltyPoints = (customer.loyaltyPoints || 0) + Math.floor(totalAmount / 100);
        customer.lastPurchaseDate = newSale.createdAt;
      }
    }

    // Update Prescription status if attached
    if (saleData.prescriptionId) {
      const rx = this.prescriptions.find(p => p.id === saleData.prescriptionId);
      if (rx) {
        rx.status = 'FULFILLED';
        rx.updatedAt = new Date().toISOString();
      }
    }

    // Create payment ledger entry
    if (saleData.amountPaid > 0) {
      this.payments.push({
        id: `pay_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        paymentNumber: `PAY-${receiptNumber}`,
        type: 'SALE_PAYMENT',
        referenceId: newSale.id,
        customerId: saleData.customerId,
        customerName: saleData.customerName,
        amount: Math.min(saleData.amountPaid, totalAmount),
        paymentMethod: saleData.paymentMethod,
        paymentDate: newSale.createdAt,
        processedBy: saleData.cashierId,
        processorName: saleData.cashierName,
      });
    }

    // Refresh stock flags
    this.refreshStockQuantities();
    this.generateSystemNotifications();

    this.logAudit({
      userId: saleData.cashierId,
      userName: saleData.cashierName,
      userRole: 'CASHIER',
      action: 'SALE_COMPLETED',
      entityType: 'SALE',
      entityId: newSale.id,
      newValue: { receiptNumber, totalAmount, paymentMethod: saleData.paymentMethod, itemsCount: fulfilledSaleItems.length },
    });

    return newSale;
  }

  // =================== RETURNS & REFUNDS ===================
  public processReturnRefund(params: {
    saleId: string;
    items: { saleItemId: string; quantityReturned: number }[];
    refundMethod: 'CASH' | 'BANK_TRANSFER' | 'STORE_CREDIT';
    restockStatus: 'RESTOCKED' | 'DISCARDED_DAMAGED' | 'QUARANTINED';
    reason: string;
    actor: { id: string; name: string; role: Role };
  }): SaleReturn {
    const sale = this.sales.find(s => s.id === params.saleId);
    if (!sale) throw new Error('Original sale not found');

    const returnNumber = `RET-${Date.now().toString().slice(-6)}`;
    let totalRefund = 0;
    const returnItems: ReturnItem[] = [];

    for (const ret of params.items) {
      const saleItem = sale.items.find(si => si.id === ret.saleItemId);
      if (!saleItem) throw new Error(`Sale item ${ret.saleItemId} not found in this transaction`);
      if (ret.quantityReturned > saleItem.quantity) {
        throw new Error(`Cannot return ${ret.quantityReturned} units. Only ${saleItem.quantity} were purchased.`);
      }

      const unitRefund = (saleItem.totalPrice / saleItem.quantity);
      const itemRefundAmount = unitRefund * ret.quantityReturned;
      totalRefund += itemRefundAmount;

      returnItems.push({
        id: `reti_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        saleItemId: saleItem.id,
        medicineId: saleItem.medicineId,
        medicineName: saleItem.medicineName,
        batchId: saleItem.batchId,
        batchNumber: saleItem.batchNumber,
        quantityReturned: ret.quantityReturned,
        unitRefundPrice: unitRefund,
        totalRefundAmount: itemRefundAmount,
      });

      // Restore inventory if restocked
      if (params.restockStatus === 'RESTOCKED') {
        const batch = this.batches.find(b => b.id === saleItem.batchId);
        if (batch) {
          batch.quantityRemaining += ret.quantityReturned;
          if (batch.status === 'DEPLETED') batch.status = 'ACTIVE';
        }
        const med = this.medicines.find(m => m.id === saleItem.medicineId);
        if (med) {
          const prev = med.currentQuantity;
          med.currentQuantity += ret.quantityReturned;
          this.recordInventoryTx({
            medicineId: med.id,
            medicineName: med.name,
            batchId: saleItem.batchId,
            batchNumber: saleItem.batchNumber,
            transactionType: 'SALE_RETURN',
            quantity: ret.quantityReturned,
            previousQuantity: prev,
            newQuantity: med.currentQuantity,
            referenceId: returnNumber,
            notes: `Return against ${sale.receiptNumber}: ${params.reason}`,
            userName: params.actor.name,
          });
        }
      }
    }

    const saleReturn: SaleReturn = {
      id: `ret_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      returnNumber,
      originalSaleId: sale.id,
      originalReceiptNumber: sale.receiptNumber,
      customerId: sale.customerId,
      customerName: sale.customerName,
      processedBy: params.actor.id,
      processorName: params.actor.name,
      totalRefundAmount: totalRefund,
      refundMethod: params.refundMethod,
      restockStatus: params.restockStatus,
      reason: params.reason,
      items: returnItems,
      createdAt: new Date().toISOString(),
    };

    this.returns.unshift(saleReturn);
    this.refreshStockQuantities();

    this.logAudit({
      userId: params.actor.id,
      userName: params.actor.name,
      userRole: params.actor.role,
      action: 'RETURN_PROCESSED',
      entityType: 'RETURN',
      entityId: saleReturn.id,
      newValue: { returnNumber, refundAmount: totalRefund, reason: params.reason },
    });

    return saleReturn;
  }

  // =================== PRESCRIPTIONS ===================
  public getPrescriptions(status?: string) {
    let list = [...this.prescriptions];
    if (status) {
      list = list.filter(p => p.status === status);
    }
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public createPrescription(rxData: Omit<Prescription, 'id' | 'prescriptionNumber' | 'createdAt' | 'status'>, actor?: { id: string; name: string; role: Role }) {
    const rxNumber = `RX-${new Date().getFullYear()}-${String(this.prescriptions.length + 1).padStart(4, '0')}`;
    const id = `rx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    const newRx: Prescription = {
      ...rxData,
      id,
      prescriptionNumber: rxNumber,
      status: 'PENDING',
      pharmacistId: actor?.id,
      pharmacistName: actor?.name,
      createdAt: new Date().toISOString(),
    };

    this.prescriptions.unshift(newRx);
    this.generateSystemNotifications();

    this.logAudit({
      userName: actor?.name || 'Pharmacist',
      userRole: actor?.role || 'PHARMACIST',
      action: 'PRESCRIPTION_REGISTERED',
      entityType: 'PRESCRIPTION',
      entityId: id,
      newValue: { rxNumber, patient: newRx.patientName, doctor: newRx.doctorName },
    });

    return newRx;
  }

  public updatePrescriptionStatus(id: string, status: Prescription['status'], notes?: string, actor?: { name: string; role: Role }) {
    const rx = this.prescriptions.find(p => p.id === id);
    if (!rx) return null;
    rx.status = status;
    if (notes) rx.notes = `${rx.notes ? rx.notes + ' | ' : ''}${notes}`;
    rx.updatedAt = new Date().toISOString();

    this.logAudit({
      userName: actor?.name || 'Pharmacist',
      userRole: actor?.role || 'PHARMACIST',
      action: 'PRESCRIPTION_STATUS_UPDATED',
      entityType: 'PRESCRIPTION',
      entityId: id,
      newValue: { status },
    });

    return rx;
  }

  // =================== CUSTOMERS & SUPPLIERS ===================
  public getCustomers(search?: string) {
    let list = [...this.customers];
    if (search) {
      const q = search.toLowerCase().trim();
      list = list.filter(c => c.fullName.toLowerCase().includes(q) || c.phone.includes(q) || (c.email && c.email.toLowerCase().includes(q)));
    }
    return list;
  }

  public createCustomer(custData: Omit<Customer, 'id' | 'createdAt' | 'outstandingBalance' | 'loyaltyPoints'>, actor?: { name: string; role: Role }) {
    const id = `cust_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const newCust: Customer = {
      ...custData,
      id,
      outstandingBalance: 0,
      loyaltyPoints: 0,
      createdAt: new Date().toISOString(),
    };
    this.customers.push(newCust);
    return newCust;
  }

  public recordCustomerPayment(customerId: string, amount: number, paymentMethod: Payment['paymentMethod'], notes?: string, actor?: { id: string; name: string }) {
    const cust = this.customers.find(c => c.id === customerId);
    if (!cust) throw new Error('Customer not found');

    cust.outstandingBalance = Math.max(0, cust.outstandingBalance - amount);

    const payment: Payment = {
      id: `pay_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      paymentNumber: `CPAY-${Date.now().toString().slice(-6)}`,
      type: 'CUSTOMER_RECEIPT',
      customerId,
      customerName: cust.fullName,
      amount,
      paymentMethod,
      paymentDate: new Date().toISOString(),
      processedBy: actor?.id,
      processorName: actor?.name,
      notes: notes || `Settlement of outstanding balance for ${cust.fullName}`,
    };

    this.payments.unshift(payment);
    return { customer: cust, payment };
  }

  public getSuppliers() {
    return this.suppliers;
  }

  public createSupplier(supData: Omit<Supplier, 'id' | 'createdAt' | 'outstandingBalance'>) {
    const id = `sup_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const newSup: Supplier = {
      ...supData,
      id,
      outstandingBalance: 0,
      createdAt: new Date().toISOString(),
    };
    this.suppliers.push(newSup);
    return newSup;
  }

  public recordSupplierPayment(supplierId: string, amount: number, paymentMethod: Payment['paymentMethod'], notes?: string, actor?: { id: string; name: string }) {
    const sup = this.suppliers.find(s => s.id === supplierId);
    if (!sup) throw new Error('Supplier not found');

    sup.outstandingBalance = Math.max(0, sup.outstandingBalance - amount);

    const payment: Payment = {
      id: `pay_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      paymentNumber: `SPAY-${Date.now().toString().slice(-6)}`,
      type: 'SUPPLIER_PAYMENT',
      supplierId,
      supplierName: sup.companyName,
      amount,
      paymentMethod,
      paymentDate: new Date().toISOString(),
      processedBy: actor?.id,
      processorName: actor?.name,
      notes: notes || `Supplier balance settlement for ${sup.companyName}`,
    };

    this.payments.unshift(payment);
    return { supplier: sup, payment };
  }

  // =================== PURCHASING & PO ===================
  public getPurchaseOrders(status?: string) {
    let list = [...this.purchaseOrders];
    if (status) {
      list = list.filter(po => po.status === status);
    }
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public createPurchaseOrder(poData: {
    supplierId: string;
    expectedDeliveryDate?: string;
    notes?: string;
    items: { medicineId: string; quantityOrdered: number; unitPurchasePrice: number }[];
    actor: { id: string; name: string; role: Role };
  }) {
    const sup = this.suppliers.find(s => s.id === poData.supplierId);
    if (!sup) throw new Error('Supplier not found');

    const poNumber = `PO-${new Date().getFullYear()}-${String(this.purchaseOrders.length + 1).padStart(4, '0')}`;
    let subtotal = 0;

    const poItems: PurchaseItem[] = poData.items.map(item => {
      const med = this.medicines.find(m => m.id === item.medicineId);
      const total = item.quantityOrdered * item.unitPurchasePrice;
      subtotal += total;
      return {
        id: `poi_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        medicineId: item.medicineId,
        medicineName: med?.name || 'Unknown Item',
        quantityOrdered: item.quantityOrdered,
        quantityReceived: 0,
        unitPurchasePrice: item.unitPurchasePrice,
        totalPrice: total,
      };
    });

    const tax = (subtotal * (this.settings.taxRate || 0)) / 100;
    const totalAmount = subtotal + tax;

    const newPO: PurchaseOrder = {
      id: `po_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      poNumber,
      supplierId: sup.id,
      supplierName: sup.companyName,
      createdBy: poData.actor.id,
      creatorName: poData.actor.name,
      status: 'SUBMITTED',
      subtotal,
      taxAmount: tax,
      totalAmount,
      amountPaid: 0,
      expectedDeliveryDate: poData.expectedDeliveryDate,
      notes: poData.notes,
      items: poItems,
      createdAt: new Date().toISOString(),
    };

    this.purchaseOrders.unshift(newPO);
    this.generateSystemNotifications();

    this.logAudit({
      userId: poData.actor.id,
      userName: poData.actor.name,
      userRole: poData.actor.role,
      action: 'PURCHASE_ORDER_CREATED',
      entityType: 'PURCHASE_ORDER',
      entityId: newPO.id,
      newValue: { poNumber, totalAmount, supplier: sup.companyName },
    });

    return newPO;
  }

  public receivePurchaseOrder(poId: string, receivedBatches: {
    itemId: string;
    quantityReceived: number;
    batchNumber: string;
    expiryDate: string;
    sellingPrice?: number;
  }[], actor: { id: string; name: string; role: Role }) {
    const po = this.purchaseOrders.find(p => p.id === poId);
    if (!po) throw new Error('Purchase Order not found');

    for (const rb of receivedBatches) {
      const item = po.items.find(i => i.id === rb.itemId);
      if (!item) continue;

      item.quantityReceived = (item.quantityReceived || 0) + rb.quantityReceived;
      item.batchNumber = rb.batchNumber;
      item.expiryDate = rb.expiryDate;

      const med = this.medicines.find(m => m.id === item.medicineId);
      const sellPrice = rb.sellingPrice || (med ? med.sellingPrice : item.unitPurchasePrice * 1.4);

      // Create new Batch in inventory
      this.createBatch({
        batchNumber: rb.batchNumber,
        medicineId: item.medicineId,
        supplierId: po.supplierId,
        purchaseOrderId: po.id,
        expiryDate: rb.expiryDate,
        purchasePrice: item.unitPurchasePrice,
        sellingPrice: sellPrice,
        quantityReceived: rb.quantityReceived,
        quantityRemaining: rb.quantityReceived,
      }, actor);
    }

    po.status = 'RECEIVED';
    po.receivedDate = new Date().toISOString();
    po.updatedAt = new Date().toISOString();

    // Increase Supplier Outstanding Balance
    const sup = this.suppliers.find(s => s.id === po.supplierId);
    if (sup) {
      sup.outstandingBalance += po.totalAmount;
    }

    this.refreshStockQuantities();
    this.generateSystemNotifications();

    this.logAudit({
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      action: 'PURCHASE_ORDER_RECEIVED',
      entityType: 'PURCHASE_ORDER',
      entityId: po.id,
      newValue: { poNumber: po.poNumber, totalAmount: po.totalAmount },
    });

    return po;
  }

  // =================== EXPENSES ===================
  public getExpenses() {
    return this.expenses.sort((a, b) => b.expenseDate.localeCompare(a.expenseDate));
  }

  public createExpense(expData: Omit<Expense, 'id' | 'expenseNumber' | 'createdAt'>, actor?: { id: string; name: string; role: Role }) {
    const id = `exp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const expenseNumber = `EXP-${new Date().getFullYear()}-${String(this.expenses.length + 1).padStart(4, '0')}`;

    const newExpense: Expense = {
      ...expData,
      id,
      expenseNumber,
      recordedBy: actor?.id,
      recorderName: actor?.name,
      createdAt: new Date().toISOString(),
    };

    this.expenses.unshift(newExpense);

    this.logAudit({
      userName: actor?.name || 'Manager',
      userRole: actor?.role || 'MANAGER',
      action: 'EXPENSE_RECORDED',
      entityType: 'EXPENSE',
      entityId: id,
      newValue: { expenseNumber, title: newExpense.title, amount: newExpense.amount },
    });

    return newExpense;
  }

  // =================== DASHBOARD & METRICS ===================
  public getDashboardMetrics(dateFilter?: 'today' | 'week' | 'month' | 'year' | 'all'): DashboardMetrics {
    this.refreshStockQuantities();

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    // Compute sales summaries
    const salesToday = this.sales.filter(s => s.createdAt.startsWith(todayStr));
    const totalSalesToday = salesToday.reduce((sum, s) => sum + s.totalAmount, 0);

    // Week start
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(now.getDate() - 7);
    const salesWeek = this.sales.filter(s => new Date(s.createdAt) >= oneWeekAgo);
    const totalSalesWeek = salesWeek.reduce((sum, s) => sum + s.totalAmount, 0);

    // Month start
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const salesMonth = this.sales.filter(s => new Date(s.createdAt) >= monthStart);
    const totalSalesMonth = salesMonth.reduce((sum, s) => sum + s.totalAmount, 0);

    // Year start
    const yearStart = new Date(now.getFullYear(), 0, 1);
    const salesYear = this.sales.filter(s => new Date(s.createdAt) >= yearStart);
    const totalSalesYear = salesYear.reduce((sum, s) => sum + s.totalAmount, 0);

    // Gross & Net Profit Month
    let grossProfitMonth = 0;
    salesMonth.forEach(sale => {
      sale.items.forEach(item => {
        grossProfitMonth += (item.unitPrice - item.unitCost) * item.quantity - item.discountAmount;
      });
    });

    const expensesMonth = this.expenses
      .filter(e => new Date(e.expenseDate) >= monthStart)
      .reduce((sum, e) => sum + e.amount, 0);

    const netProfitMonth = grossProfitMonth - expensesMonth;

    // Inventory & Batch alerts
    const totalMedicinesCount = this.medicines.length;
    const totalInventoryValue = this.batches
      .filter(b => b.quantityRemaining > 0 && b.expiryDate >= todayStr)
      .reduce((sum, b) => sum + (b.quantityRemaining * b.purchasePrice), 0);

    const lowStockCount = this.medicines.filter(m => m.currentQuantity <= m.reorderLevel).length;

    const expiredCount = this.batches.filter(b => b.quantityRemaining > 0 && b.expiryDate < todayStr).length;

    const alertDate = new Date();
    alertDate.setDate(alertDate.getDate() + this.settings.expiryAlertDays);
    const alertDateStr = alertDate.toISOString().split('T')[0];

    const expiringSoonCount = this.batches.filter(b => 
      b.quantityRemaining > 0 && b.expiryDate >= todayStr && b.expiryDate <= alertDateStr
    ).length;

    const totalCustomersCount = this.customers.length;
    const pendingPrescriptionsCount = this.prescriptions.filter(p => p.status === 'PENDING').length;

    const outstandingCustomerReceivables = this.customers.reduce((sum, c) => sum + c.outstandingBalance, 0);
    const outstandingSupplierPayables = this.suppliers.reduce((sum, s) => sum + s.outstandingBalance, 0);

    // 7-day Sales Chart
    const salesByDay: { date: string; sales: number; profit: number; transactions: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const dStr = d.toISOString().split('T')[0];
      const daySales = this.sales.filter(s => s.createdAt.startsWith(dStr));
      const dayTotal = daySales.reduce((sum, s) => sum + s.totalAmount, 0);
      let dayProfit = 0;
      daySales.forEach(s => s.items.forEach(it => {
        dayProfit += (it.unitPrice - it.unitCost) * it.quantity - it.discountAmount;
      }));

      salesByDay.push({
        date: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        sales: dayTotal,
        profit: Math.max(0, dayProfit),
        transactions: daySales.length,
      });
    }

    // Sales by payment method
    const paymentMap: Record<string, { total: number; count: number }> = {};
    this.sales.forEach(s => {
      if (!paymentMap[s.paymentMethod]) paymentMap[s.paymentMethod] = { total: 0, count: 0 };
      paymentMap[s.paymentMethod].total += s.totalAmount;
      paymentMap[s.paymentMethod].count += 1;
    });

    const salesByPaymentMethod = Object.entries(paymentMap).map(([method, data]) => ({
      method,
      total: data.total,
      count: data.count,
    }));

    // Top selling medicines
    const medicineSalesMap: Record<string, { id: string; name: string; quantitySold: number; revenue: number }> = {};
    this.sales.forEach(s => {
      s.items.forEach(it => {
        if (!medicineSalesMap[it.medicineId]) {
          medicineSalesMap[it.medicineId] = { id: it.medicineId, name: it.medicineName, quantitySold: 0, revenue: 0 };
        }
        medicineSalesMap[it.medicineId].quantitySold += it.quantity;
        medicineSalesMap[it.medicineId].revenue += it.totalPrice;
      });
    });

    const topSellingMedicines = Object.values(medicineSalesMap)
      .sort((a, b) => b.quantitySold - a.quantitySold)
      .slice(0, 5);

    return {
      totalSalesToday,
      totalSalesWeek,
      totalSalesMonth,
      totalSalesYear,
      grossProfitMonth,
      netProfitMonth,
      totalMedicinesCount,
      totalInventoryValue,
      lowStockCount,
      expiredCount,
      expiringSoonCount,
      totalCustomersCount,
      pendingPrescriptionsCount,
      outstandingCustomerReceivables,
      outstandingSupplierPayables,
      salesByDay,
      salesByPaymentMethod,
      topSellingMedicines,
      recentTransactions: this.sales.slice(0, 5),
      recentPrescriptions: this.prescriptions.slice(0, 5),
    };
  }

  // =================== NOTIFICATIONS & ALERTS ===================
  public generateSystemNotifications() {
    const today = new Date().toISOString().split('T')[0];
    const alertDate = new Date();
    alertDate.setDate(alertDate.getDate() + this.settings.expiryAlertDays);
    const alertDateStr = alertDate.toISOString().split('T')[0];

    const newNotifications: Notification[] = [];

    // Low stock alerts
    this.medicines.forEach(m => {
      if (m.currentQuantity <= m.reorderLevel && m.status === 'ACTIVE') {
        newNotifications.push({
          id: `notif_low_${m.id}`,
          type: 'LOW_STOCK',
          title: `Low Stock Alert: ${m.name}`,
          message: `Current stock is ${m.currentQuantity} units (Reorder Threshold: ${m.reorderLevel}). Order from supplier soon.`,
          severity: m.currentQuantity === 0 ? 'CRITICAL' : 'WARNING',
          isRead: false,
          targetRole: 'INVENTORY_MANAGER',
          referenceLink: '/inventory',
          createdAt: new Date().toISOString(),
        });
      }
    });

    // Soon expiring batches
    this.batches.forEach(b => {
      if (b.quantityRemaining > 0) {
        if (b.expiryDate < today) {
          newNotifications.push({
            id: `notif_exp_${b.id}`,
            type: 'EXPIRED_MEDICINE',
            title: `Expired Batch Quarantined: ${b.medicineName}`,
            message: `Batch ${b.batchNumber} expired on ${b.expiryDate}. ${b.quantityRemaining} units must be removed from dispensing shelves.`,
            severity: 'CRITICAL',
            isRead: false,
            targetRole: 'PHARMACIST',
            referenceLink: '/batches',
            createdAt: new Date().toISOString(),
          });
        } else if (b.expiryDate <= alertDateStr) {
          newNotifications.push({
            id: `notif_soon_${b.id}`,
            type: 'EXPIRING_SOON',
            title: `Batch Expiring Soon: ${b.medicineName}`,
            message: `Batch ${b.batchNumber} (${b.quantityRemaining} units) expires on ${b.expiryDate} (under ${this.settings.expiryAlertDays} days). Prioritize FEFO dispensing.`,
            severity: 'WARNING',
            isRead: false,
            targetRole: 'PHARMACIST',
            referenceLink: '/batches',
            createdAt: new Date().toISOString(),
          });
        }
      }
    });

    // Pending Prescriptions
    const pendingRx = this.prescriptions.filter(p => p.status === 'PENDING');
    if (pendingRx.length > 0) {
      newNotifications.push({
        id: `notif_rx_pending`,
        type: 'PENDING_PRESCRIPTION',
        title: `${pendingRx.length} Prescription(s) Awaiting Dispensing`,
        message: `Registered doctor prescriptions are waiting for clinical pharmacist fulfillment.`,
        severity: 'INFO',
        isRead: false,
        targetRole: 'PHARMACIST',
        referenceLink: '/prescriptions',
        createdAt: new Date().toISOString(),
      });
    }

    this.notifications = newNotifications;
  }

  public getNotifications() {
    this.generateSystemNotifications();
    return this.notifications;
  }

  public markNotificationAsRead(id: string) {
    const n = this.notifications.find(x => x.id === id);
    if (n) n.isRead = true;
    return n;
  }

  // =================== AUDIT LOGS & SETTINGS ===================
  public logAudit(log: Omit<AuditLog, 'id' | 'createdAt'>) {
    const newLog: AuditLog = {
      ...log,
      id: `aud_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.auditLogs.unshift(newLog);
    return newLog;
  }

  public getAuditLogs(limit: number = 100) {
    return this.auditLogs.slice(0, limit);
  }

  public getSettings() {
    return this.settings;
  }

  public updateSettings(updates: Partial<SystemSettings>, actor?: { name: string; role: Role }) {
    this.settings = { ...this.settings, ...updates };
    this.logAudit({
      userName: actor?.name || 'Admin',
      userRole: actor?.role || 'ADMIN',
      action: 'SYSTEM_SETTINGS_UPDATED',
      entityType: 'SETTINGS',
      newValue: updates,
    });
    this.generateSystemNotifications();
    return this.settings;
  }

  public getInventoryTransactions(limit: number = 100) {
    return this.inventoryTransactions.slice(0, limit);
  }

  private recordInventoryTx(tx: Omit<InventoryTransaction, 'id' | 'createdAt'>) {
    const newTx: InventoryTransaction = {
      ...tx,
      id: `itx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.inventoryTransactions.unshift(newTx);
    return newTx;
  }

  // Export full database snapshot as JSON backup
  public exportDataSnapshot() {
    return {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      settings: this.settings,
      users: this.getUsers(),
      categories: this.categories,
      manufacturers: this.manufacturers,
      suppliers: this.suppliers,
      medicines: this.medicines,
      batches: this.batches,
      customers: this.customers,
      prescriptions: this.prescriptions,
      sales: this.sales,
      returns: this.returns,
      purchaseOrders: this.purchaseOrders,
      payments: this.payments,
      expenses: this.expenses,
      auditLogs: this.auditLogs,
    };
  }
}

// Singleton database instance
export const db = new PharmacyDatabase();
