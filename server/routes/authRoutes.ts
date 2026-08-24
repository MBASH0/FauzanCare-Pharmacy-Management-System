import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../db/database';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();
const JWT_SECRET = process.env.AUTH_SECRET || 'medicare_jwt_secret_dev_key_2026';

// POST /api/auth/login
router.post('/login', (req: AuthRequest, res: Response) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ success: false, error: 'Username and password are required.' });
  }

  const userWithPassword = db.getUserByUsername(username);
  if (!userWithPassword) {
    return res.status(401).json({ success: false, error: 'Invalid username or password.' });
  }

  if (userWithPassword.status !== 'ACTIVE') {
    return res.status(403).json({ success: false, error: `Account is ${userWithPassword.status.toLowerCase()}. Please contact administrator.` });
  }

  const isValidPassword = bcrypt.compareSync(password, userWithPassword.passwordHash);
  if (!isValidPassword) {
    return res.status(401).json({ success: false, error: 'Invalid username or password.' });
  }

  db.updateLastLogin(userWithPassword.id);

  const token = jwt.sign(
    { id: userWithPassword.id, username: userWithPassword.username, role: userWithPassword.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  const { passwordHash, ...user } = userWithPassword;

  db.logAudit({
    userId: user.id,
    userName: user.fullName,
    userRole: user.role,
    action: 'USER_LOGIN',
    entityType: 'AUTH',
    entityId: user.id,
    ipAddress: req.ip || '127.0.0.1',
    userAgent: req.headers['user-agent'],
  });

  return res.json({
    success: true,
    data: {
      token,
      user,
    },
  });
});

// GET /api/auth/me
router.get('/me', authenticateToken, (req: AuthRequest, res: Response) => {
  if (!req.user) return res.status(401).json({ success: false, error: 'Not authenticated' });
  const user = db.getUserById(req.user.id);
  if (!user) return res.status(404).json({ success: false, error: 'User not found' });
  return res.json({ success: true, data: user });
});

// POST /api/auth/logout
router.post('/logout', authenticateToken, (req: AuthRequest, res: Response) => {
  if (req.user) {
    db.logAudit({
      userId: req.user.id,
      userName: req.user.fullName,
      userRole: req.user.role,
      action: 'USER_LOGOUT',
      entityType: 'AUTH',
      entityId: req.user.id,
    });
  }
  return res.json({ success: true, message: 'Logged out successfully' });
});

// GET /api/auth/users (Admin / Manager only)
router.get('/users', authenticateToken, requireRole(['ADMIN', 'MANAGER']), (req: AuthRequest, res: Response) => {
  return res.json({ success: true, data: db.getUsers() });
});

// POST /api/auth/users (Admin only)
router.post('/users', authenticateToken, requireRole(['ADMIN']), (req: AuthRequest, res: Response) => {
  const { fullName, username, email, password, role, phone, status } = req.body;

  if (!fullName || !username || !email || !password || !role) {
    return res.status(400).json({ success: false, error: 'All fields are required.' });
  }

  const existing = db.getUserByUsername(username);
  if (existing) {
    return res.status(400).json({ success: false, error: 'Username or email is already taken.' });
  }

  const id = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const passwordHash = bcrypt.hashSync(password, 10);

  const newUser = db.createUser({
    id,
    fullName,
    username,
    email,
    passwordHash,
    role,
    phone,
    status: status || 'ACTIVE',
    createdAt: new Date().toISOString(),
  });

  return res.json({ success: true, data: newUser });
});

// PUT /api/auth/users/:id (Admin only)
router.put('/users/:id', authenticateToken, requireRole(['ADMIN']), (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { fullName, email, role, phone, status, password } = req.body;

  const updates: any = {};
  if (fullName) updates.fullName = fullName;
  if (email) updates.email = email;
  if (role) updates.role = role;
  if (phone !== undefined) updates.phone = phone;
  if (status) updates.status = status;
  if (password) updates.passwordHash = bcrypt.hashSync(password, 10);

  const updated = db.updateUser(id, updates);
  if (!updated) return res.status(404).json({ success: false, error: 'User not found' });

  return res.json({ success: true, data: updated });
});

export default router;
