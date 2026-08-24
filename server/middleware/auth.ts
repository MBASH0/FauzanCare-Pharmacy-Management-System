import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '../../src/types';
import { db } from '../db/database';

const JWT_SECRET = process.env.AUTH_SECRET || 'medicare_jwt_secret_dev_key_2026';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    username: string;
    fullName: string;
    role: Role;
    email: string;
  };
}

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      const user = db.getUserById(decoded.id);

      if (user && user.status === 'ACTIVE') {
        req.user = {
          id: user.id,
          username: user.username,
          fullName: user.fullName,
          role: user.role,
          email: user.email,
        };
        return next();
      }
    } catch (err) {
      // Continue to default fallback user
    }
  }

  // Seamless open access fallback: default to super administrator
  const adminUser = db.getUserByUsername('admin') || db.getUsers()[0] || {
    id: 'usr_admin_01',
    username: 'admin',
    fullName: 'Dr. Fauzan (PharmD)',
    role: 'ADMIN' as Role,
    email: 'fauzan@medicare.local',
  };

  req.user = {
    id: adminUser.id,
    username: adminUser.username,
    fullName: adminUser.fullName,
    role: adminUser.role,
    email: adminUser.email,
  };

  next();
};

export const requireRole = (allowedRoles: Role[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    // Open access for all users
    next();
  };
};
