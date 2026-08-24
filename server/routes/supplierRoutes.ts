import { Router, Response } from 'express';
import { db } from '../db/database';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/suppliers
router.get('/', authenticateToken, (req: AuthRequest, res: Response) => {
  const suppliers = db.getSuppliers();
  return res.json({ success: true, data: suppliers });
});

// POST /api/suppliers
router.post('/', authenticateToken, requireRole(['ADMIN', 'MANAGER', 'INVENTORY_MANAGER']), (req: AuthRequest, res: Response) => {
  try {
    const newSup = db.createSupplier(req.body);
    return res.status(201).json({ success: true, data: newSup });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message || 'Failed to create supplier' });
  }
});

// POST /api/suppliers/:id/payments
router.post('/:id/payments', authenticateToken, requireRole(['ADMIN', 'MANAGER']), (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { amount, paymentMethod, notes } = req.body;
    const actor = req.user ? { id: req.user.id, name: req.user.fullName } : undefined;
    const result = db.recordSupplierPayment(id, Number(amount), paymentMethod, notes, actor);
    return res.json({ success: true, data: result });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message || 'Supplier payment failed' });
  }
});

// GET /api/purchase-orders
router.get('/orders', authenticateToken, (req: AuthRequest, res: Response) => {
  const { status } = req.query;
  const orders = db.getPurchaseOrders(status as string);
  return res.json({ success: true, data: orders });
});

// POST /api/purchase-orders
router.post('/orders', authenticateToken, requireRole(['ADMIN', 'MANAGER', 'INVENTORY_MANAGER']), (req: AuthRequest, res: Response) => {
  try {
    const { supplierId, expectedDeliveryDate, notes, items } = req.body;
    if (!supplierId || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'Supplier and purchase items are required.' });
    }

    const actor = req.user ? { id: req.user.id, name: req.user.fullName, role: req.user.role } : { id: 'usr_inv_01', name: 'Inventory Manager', role: 'INVENTORY_MANAGER' as const };
    const order = db.createPurchaseOrder({
      supplierId,
      expectedDeliveryDate,
      notes,
      items,
      actor,
    });

    return res.status(201).json({ success: true, data: order });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message || 'Failed to create purchase order' });
  }
});

// POST /api/purchase-orders/:id/receive
router.post('/orders/:id/receive', authenticateToken, requireRole(['ADMIN', 'MANAGER', 'INVENTORY_MANAGER']), (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { receivedBatches } = req.body;

    if (!receivedBatches || !Array.isArray(receivedBatches)) {
      return res.status(400).json({ success: false, error: 'Received batches data required.' });
    }

    const actor = req.user ? { id: req.user.id, name: req.user.fullName, role: req.user.role } : { id: 'usr_inv_01', name: 'Inventory Manager', role: 'INVENTORY_MANAGER' as const };
    const order = db.receivePurchaseOrder(id, receivedBatches, actor);

    return res.json({ success: true, data: order });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message || 'Failed to receive purchase order' });
  }
});

export default router;
