import express from 'express';
import cors from 'cors';
import scanRoutes from './routes/scanRoutes.js';
import thinkRoutes from './routes/thinkRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { authenticateUser } from './middleware/authenticateUser.js';
import { getDatabaseStatus } from './config/supabase.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp(authenticate = authenticateUser) {
  const app = express();

  app.disable('x-powered-by');
  app.use(cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }));
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', async (_req, res, next) => {
    try {
      const database = await getDatabaseStatus();
      res.json({
        status: 'ok',
        service: 'Adversa AI API',
        database,
        liveScansEnabled: Boolean(process.env.SCAN_ALLOWED_HOSTS?.trim()),
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
        authenticationConfigured: Boolean(process.env.SUPABASE_URL &&
          process.env.SUPABASE_SECRET_KEY &&
          (process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY))
      });
    } catch (error) {
      next(error);
    }
  });

  app.use('/api/auth', createAuthRoutes(authenticate));
  app.use('/api/think', authenticate, thinkRoutes);
  app.use('/api/dashboard', authenticate, dashboardRoutes);
  app.use('/api', authenticate, scanRoutes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp();
