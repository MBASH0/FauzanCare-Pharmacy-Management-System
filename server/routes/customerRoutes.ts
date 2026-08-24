import { Router, Response } from 'express';
import { db } from '../db/database';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/customers
router.get('/', authenticateToken, (req: AuthRequest, res: Response) => {
  const { search } = req.query;
  const customers = db.getCustomers(search as string);
  return res.json({ success: true, data: customers });
});

// POST /api/customers
router.post('/', authenticateToken, requireRole(['ADMIN', 'MANAGER', 'PHARMACIST', 'CASHIER']), (req: AuthRequest, res: Response) => {
  try {
    const actor = req.user ? { name: req.user.fullName, role: req.user.role } : undefined;
    const newCust = db.createCustomer(req.body, actor);
    return res.status(201).json({ success: true, data: newCust });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message || 'Failed to create customer' });
  }
});

// POST /api/customers/:id/payments
router.post('/:id/payments', authenticateToken, requireRole(['ADMIN', 'MANAGER', 'CASHIER']), (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { amount, paymentMethod, notes } = req.body;

    if (!amount || amount <= 0 || !paymentMethod) {
      return res.status(400).json({ success: false, error: 'Valid payment amount and payment method are required.' });
    }

    const actor = req.user ? { id: req.user.id, name: req.user.fullName } : undefined;
    const result = db.recordCustomerPayment(id, Number(amount), paymentMethod, notes, actor);
    return res.json({ success: true, data: result });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message || 'Payment failed' });
  }
});

export default router;
