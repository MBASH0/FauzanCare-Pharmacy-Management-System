import { Router, Response } from 'express';
import { db } from '../db/database';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/medicines
router.get('/', (req: AuthRequest, res: Response) => {
  const { search, categoryId, status, prescriptionRequired } = req.query;
  const medicines = db.getMedicines({
    search: search as string,
    categoryId: categoryId as string,
    status: status as string,
    prescriptionRequired: prescriptionRequired !== undefined ? prescriptionRequired === 'true' : undefined,
  });
  return res.json({ success: true, data: medicines });
});

// GET /api/medicines/barcode/:barcode
router.get('/barcode/:barcode', (req: AuthRequest, res: Response) => {
  const { barcode } = req.params;
  const medicine = db.getMedicineByBarcode(barcode);
  if (!medicine) {
    return res.status(404).json({ success: false, error: `No medicine found matching barcode/SKU: ${barcode}` });
  }
  return res.json({ success: true, data: medicine });
});

// GET /api/medicines/:id
router.get('/:id', (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const medicine = db.getMedicineById(id);
  if (!medicine) {
    return res.status(404).json({ success: false, error: 'Medicine not found' });
  }
  return res.json({ success: true, data: medicine });
});

// POST /api/medicines
router.post('/', authenticateToken, requireRole(['ADMIN', 'MANAGER', 'INVENTORY_MANAGER', 'PHARMACIST']), (req: AuthRequest, res: Response) => {
  try {
    const actor = req.user ? { name: req.user.fullName, role: req.user.role } : undefined;
    const newMed = db.createMedicine(req.body, actor);
    return res.status(201).json({ success: true, data: newMed });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message || 'Failed to create medicine' });
  }
});

// PUT /api/medicines/:id
router.put('/:id', authenticateToken, requireRole(['ADMIN', 'MANAGER', 'INVENTORY_MANAGER', 'PHARMACIST']), (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const actor = req.user ? { name: req.user.fullName, role: req.user.role } : undefined;
    const updated = db.updateMedicine(id, req.body, actor);
    if (!updated) return res.status(404).json({ success: false, error: 'Medicine not found' });
    return res.json({ success: true, data: updated });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message || 'Failed to update medicine' });
  }
});

export default router;
