import { Router, Response } from 'express';
import { db } from '../db/database';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

// POST /api/inventory/adjust
router.post('/adjust', authenticateToken, requireRole(['ADMIN', 'MANAGER', 'INVENTORY_MANAGER']), (req: AuthRequest, res: Response) => {
  try {
    const { medicineId, batchId, adjustmentType, quantity, reason } = req.body;
    if (!medicineId || !adjustmentType || !quantity || !reason) {
      return res.status(400).json({ success: false, error: 'Medicine, adjustment type, quantity, and reason are required.' });
    }

    const actor = req.user ? { name: req.user.fullName, role: req.user.role, id: req.user.id } : undefined;
    const result = db.adjustStock({
      medicineId,
      batchId,
      adjustmentType,
      quantity: Number(quantity),
      reason,
      actor,
    });

    return res.json({ success: true, data: result });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message || 'Failed to adjust stock' });
  }
});

// GET /api/inventory/transactions
router.get('/transactions', authenticateToken, (req: AuthRequest, res: Response) => {
  const transactions = db.getInventoryTransactions(150);
  return res.json({ success: true, data: transactions });
});

export default router;
