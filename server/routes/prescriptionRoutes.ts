import { Router, Response } from 'express';
import { db } from '../db/database';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/prescriptions
router.get('/', authenticateToken, (req: AuthRequest, res: Response) => {
  const { status } = req.query;
  const prescriptions = db.getPrescriptions(status as string);
  return res.json({ success: true, data: prescriptions });
});

// POST /api/prescriptions
router.post('/', authenticateToken, requireRole(['ADMIN', 'MANAGER', 'PHARMACIST']), (req: AuthRequest, res: Response) => {
  try {
    const actor = req.user ? { id: req.user.id, name: req.user.fullName, role: req.user.role } : undefined;
    const newRx = db.createPrescription(req.body, actor);
    return res.status(201).json({ success: true, data: newRx });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message || 'Failed to create prescription' });
  }
});

// PUT /api/prescriptions/:id/status
router.put('/:id/status', authenticateToken, requireRole(['ADMIN', 'MANAGER', 'PHARMACIST']), (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    const actor = req.user ? { name: req.user.fullName, role: req.user.role } : undefined;
    const updated = db.updatePrescriptionStatus(id, status, notes, actor);
    if (!updated) return res.status(404).json({ success: false, error: 'Prescription not found' });
    return res.json({ success: true, data: updated });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message || 'Failed to update prescription status' });
  }
});

export default router;
