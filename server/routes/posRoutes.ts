import { Router, Response } from 'express';
import { db } from '../db/database';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

// POST /api/pos/checkout - Atomic POS Sale with FEFO Batch Deduction
router.post('/checkout', authenticateToken, requireRole(['ADMIN', 'MANAGER', 'PHARMACIST', 'CASHIER']), (req: AuthRequest, res: Response) => {
  try {
    const { customerId, customerName, customerPhone, prescriptionId, items, paymentMethod, amountPaid, notes } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'Cannot checkout with an empty cart.' });
    }

    if (!paymentMethod) {
      return res.status(400).json({ success: false, error: 'Payment method is required.' });
    }

    const cashierId = req.user ? req.user.id : 'usr_cashier_01';
    const cashierName = req.user ? req.user.fullName : 'System Cashier';

    const sale = db.executeSaleTransaction({
      customerId,
      customerName,
      customerPhone,
      prescriptionId,
      cashierId,
      cashierName,
      items,
      paymentMethod,
      amountPaid: Number(amountPaid) || 0,
      notes,
    });

    return res.status(201).json({ success: true, data: sale });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message || 'Transaction failed' });
  }
});

// GET /api/pos/sales - Retrieve sales history
router.get('/sales', authenticateToken, (req: AuthRequest, res: Response) => {
  const metrics = db.getDashboardMetrics();
  return res.json({ success: true, data: metrics.recentTransactions });
});

// GET /api/pos/sales/:id - Retrieve receipt by ID or Receipt Number
router.get('/sales/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const metrics = db.getDashboardMetrics();
  const sale = metrics.recentTransactions.find(s => s.id === id || s.receiptNumber === id);
  if (!sale) return res.status(404).json({ success: false, error: 'Sale receipt not found' });
  return res.json({ success: true, data: sale });
});

// POST /api/pos/returns - Controlled Return & Refund Processing
router.post('/returns', authenticateToken, requireRole(['ADMIN', 'MANAGER', 'CASHIER', 'PHARMACIST']), (req: AuthRequest, res: Response) => {
  try {
    const { saleId, items, refundMethod, restockStatus, reason } = req.body;

    if (!saleId || !items || !Array.isArray(items) || items.length === 0 || !reason) {
      return res.status(400).json({ success: false, error: 'Sale reference, return items, and justification reason are required.' });
    }

    const actor = req.user ? { id: req.user.id, name: req.user.fullName, role: req.user.role } : { id: 'usr_cashier_01', name: 'Cashier', role: 'CASHIER' as const };

    const returnRecord = db.processReturnRefund({
      saleId,
      items,
      refundMethod: refundMethod || 'CASH',
      restockStatus: restockStatus || 'RESTOCKED',
      reason,
      actor,
    });

    return res.status(201).json({ success: true, data: returnRecord });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message || 'Return processing failed' });
  }
});

export default router;
