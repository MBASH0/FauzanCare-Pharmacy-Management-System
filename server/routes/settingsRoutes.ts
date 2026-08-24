import { Router, Response } from 'express';
import { db } from '../db/database';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/settings
router.get('/', (req: AuthRequest, res: Response) => {
  const settings = db.getSettings();
  return res.json({ success: true, data: settings });
});

// PUT /api/settings
router.put('/', authenticateToken, requireRole(['ADMIN']), (req: AuthRequest, res: Response) => {
  try {
    const actor = req.user ? { name: req.user.fullName, role: req.user.role } : undefined;
    const updated = db.updateSettings(req.body, actor);
    return res.json({ success: true, data: updated });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message || 'Failed to update settings' });
  }
});

// GET /api/settings/backup - Database JSON export for PostgreSQL dump / backup
router.get('/backup', authenticateToken, requireRole(['ADMIN']), (req: AuthRequest, res: Response) => {
  const snapshot = db.exportDataSnapshot();
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename=medicare_pms_backup_${new Date().toISOString().split('T')[0]}.json`);
  return res.json(snapshot);
});

// POST /api/settings/reset-demo
router.post('/reset-demo', authenticateToken, requireRole(['ADMIN']), (req: AuthRequest, res: Response) => {
  db.seed();
  return res.json({ success: true, message: 'Database reset to initial demo state successfully' });
});

export default router;
