import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import prisma, { isPostgresMode } from './config/db.js';
import { ensureDatabaseSeeded } from './config/seedOnBoot.js';
import authRoutes from './routes/auth.routes.js';
import patientRoutes from './routes/patient.routes.js';
import userRoutes from './routes/user.routes.js';
import chatbotRoutes from './routes/chatbot.routes.js';
import { initNotificationJobs } from './jobs/notifications.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Dynamic CORS configuration allowing localhost, configured CLIENT_URL, and any Vercel deployment (*.vercel.app)
const allowedOrigins = [
  process.env.CLIENT_URL,
  process.env.CORS_ORIGIN,
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
].filter(Boolean) as string[];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
      if (!origin) return callback(null, true);

      // Allow configured static origins
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      // Allow any *.vercel.app preview or production domain
      if (/^https:\/\/[a-zA-Z0-9-]+\.vercel\.app$/.test(origin) || origin.endsWith('.vercel.app')) {
        return callback(null, true);
      }

      // Allow on-prem / render domains
      if (origin.endsWith('.onrender.com')) {
        return callback(null, true);
      }

      // Otherwise allow with fallback
      return callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json());
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Health check endpoint for Render and uptime monitoring
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok' });
});

// Detailed API Health check
app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      status: 'ok',
      database: isPostgresMode ? 'postgresql' : 'local-json',
      message: 'Hemocare Management System API is healthy and connected to database.',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      status: 'error',
      database: isPostgresMode ? 'postgresql-disconnected' : 'local-json-error',
      message: error instanceof Error ? error.message : 'Database connection check failed.',
      timestamp: new Date().toISOString(),
    });
  }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/patient', patientRoutes);
app.use('/api/user', userRoutes);
app.use('/api/chatbot', chatbotRoutes);

// Initialize background health notifications cron jobs
initNotificationJobs();

// 404 Route Handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found',
  });
});

// Global Error Handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// Bind to 0.0.0.0 so Render and cloud hosts can route incoming traffic
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Hemocare Management System API Server running on port ${PORT}`);
  console.log(`   - Health check: http://0.0.0.0:${PORT}/health`);
  console.log(`   - API Base:     http://0.0.0.0:${PORT}/api`);
  if (process.env.NODE_ENV !== 'test') {
    void ensureDatabaseSeeded();
  }
});

export default app;
