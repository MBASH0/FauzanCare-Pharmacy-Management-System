import { Router, Response } from 'express';
import { db } from '../db/database';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/batches
router.get('/', (req: AuthRequest, res: Response) => {
  const { medicineId } = req.query;
  const batches = db.getBatches(medicineId as string);
  return res.json({ success: true, data: batches });
});

// POST /api/batches
router.post('/', authenticateToken, requireRole(['ADMIN', 'MANAGER', 'INVENTORY_MANAGER']), (req: AuthRequest, res: Response) => {
  try {
    const actor = req.user ? { name: req.user.fullName, role: req.user.role } : undefined;
    const newBatch = db.createBatch(req.body, actor);
    return res.status(201).json({ success: true, data: newBatch });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message || 'Failed to create batch' });
  }
});

export default router;
