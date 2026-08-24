import { Router, Response } from 'express';
import { db } from '../db/database';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/finance/dashboard
router.get('/dashboard', authenticateToken, requireRole(['ADMIN', 'MANAGER']), (req: AuthRequest, res: Response) => {
  const filter = req.query.filter as any;
  const metrics = db.getDashboardMetrics(filter);
  return res.json({ success: true, data: metrics });
});

// GET /api/finance/expenses
router.get('/expenses', authenticateToken, requireRole(['ADMIN', 'MANAGER']), (req: AuthRequest, res: Response) => {
  const expenses = db.getExpenses();
  return res.json({ success: true, data: expenses });
});

// POST /api/finance/expenses
router.post('/expenses', authenticateToken, requireRole(['ADMIN', 'MANAGER']), (req: AuthRequest, res: Response) => {
  try {
    const { category, title, amount, expenseDate, paymentMethod, paidTo, notes } = req.body;
    if (!category || !title || !amount || !expenseDate || !paymentMethod) {
      return res.status(400).json({ success: false, error: 'Category, title, amount, expense date, and payment method are required.' });
    }

    const actor = req.user ? { id: req.user.id, name: req.user.fullName, role: req.user.role } : undefined;
    const newExp = db.createExpense({
      category,
      title,
      amount: Number(amount),
      expenseDate,
      paymentMethod,
      paidTo,
      notes,
    }, actor);

    return res.status(201).json({ success: true, data: newExp });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message || 'Failed to record expense' });
  }
});

export default router;
