import { Router, Response } from 'express';
import { db } from '../db/database';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/reports/summary
router.get('/summary', authenticateToken, (req: AuthRequest, res: Response) => {
  const metrics = db.getDashboardMetrics();
  const medicines = db.getMedicines();
  const batches = db.getBatches();
  const expenses = db.getExpenses();

  return res.json({
    success: true,
    data: {
      metrics,
      totalMedicines: medicines.length,
      activeBatches: batches.filter(b => b.quantityRemaining > 0).length,
      expiringBatches: batches.filter(b => b.daysToExpiry !== undefined && b.daysToExpiry <= 60 && b.daysToExpiry >= 0 && b.quantityRemaining > 0),
      totalExpenses: expenses.reduce((sum, e) => sum + e.amount, 0),
      inventoryValuation: batches.reduce((sum, b) => sum + (b.quantityRemaining * b.purchasePrice), 0),
      salesValuation: batches.reduce((sum, b) => sum + (b.quantityRemaining * b.sellingPrice), 0),
    },
  });
});

export default router;
