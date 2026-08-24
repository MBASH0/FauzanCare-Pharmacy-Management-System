import { Router, Response } from 'express';
import { db } from '../db/database';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/notifications
router.get('/', authenticateToken, (req: AuthRequest, res: Response) => {
  const notifications = db.getNotifications();
  return res.json({ success: true, data: notifications });
});

// POST /api/notifications/:id/read
router.post('/:id/read', authenticateToken, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const notif = db.markNotificationAsRead(id);
  return res.json({ success: true, data: notif });
});

export default router;
