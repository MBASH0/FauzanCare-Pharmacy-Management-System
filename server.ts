import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Route imports
import authRoutes from './server/routes/authRoutes';
import medicineRoutes from './server/routes/medicineRoutes';
import batchRoutes from './server/routes/batchRoutes';
import inventoryRoutes from './server/routes/inventoryRoutes';
import posRoutes from './server/routes/posRoutes';
import prescriptionRoutes from './server/routes/prescriptionRoutes';
import customerRoutes from './server/routes/customerRoutes';
import supplierRoutes from './server/routes/supplierRoutes';
import financeRoutes from './server/routes/financeRoutes';
import reportRoutes from './server/routes/reportRoutes';
import notificationRoutes from './server/routes/notificationRoutes';
import auditRoutes from './server/routes/auditRoutes';
import settingsRoutes from './server/routes/settingsRoutes';
import aiRoutes from './server/routes/aiRoutes';

export function createApiApp() {
  const app = express();

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Security headers & CORS
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    next();
  });

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString(), service: 'MediCare PMS Backend' });
  });

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/medicines', medicineRoutes);
  app.use('/api/batches', batchRoutes);
  app.use('/api/inventory', inventoryRoutes);
  app.use('/api/pos', posRoutes);
  app.use('/api/prescriptions', prescriptionRoutes);
  app.use('/api/customers', customerRoutes);
  app.use('/api/suppliers', supplierRoutes);
  app.use('/api/finance', financeRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/audit', auditRoutes);
  app.use('/api/settings', settingsRoutes);
  app.use('/api/ai', aiRoutes);

  return app;
}

async function startServer() {
  const app = createApiApp();
  const PORT = 3000;

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MediCare PMS Server running on http://0.0.0.0:${PORT}`);
  });
}

// Start if executed directly
if (process.env.NODE_ENV !== 'test') {
  startServer().catch(err => {
    console.error('Failed to start server:', err);
  });
}
