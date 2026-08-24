import { Router, Response } from 'express';
import { db } from '../db/database';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/audit
router.get('/', authenticateToken, requireRole(['ADMIN', 'MANAGER']), (req: AuthRequest, res: Response) => {
  const logs = db.getAuditLogs(150);
  return res.json({ success: true, data: logs });
});

export default router;
