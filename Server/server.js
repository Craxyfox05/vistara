import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import dotenv from 'dotenv';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import { sanitizeBody } from './middleware/sanitize.middleware.js';

import connectDB from './config/sequelize.js';
import './models/index.js';
import logger from './utils/logger.js';
import { globalLimiter } from './middleware/rateLimiter.middleware.js';
import errorHandler from './middleware/error.middleware.js';

import authRoutes from './routes/auth.routes.js';
import customerRoutes from './routes/customer.routes.js';
import appointmentRoutes from './routes/appointment.routes.js';
import invoiceRoutes from './routes/invoice.routes.js';
import inventoryRoutes from './routes/inventory.routes.js';
import staffRoutes from './routes/staff.routes.js';
import serviceRoutes from './routes/service.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import attendanceRoutes from './routes/attendance.routes.js';
import permissionsRoutes from './routes/permissions.routes.js';
import membershipPlanRoutes from './routes/membershipPlan.routes.js';
import subscriptionRoutes from './routes/subscription.routes.js';
import enquiryRoutes from './routes/enquiry.routes.js';
import membershipSettingRoutes from './routes/membershipSetting.routes.js';
import membershipHistoryRoutes from './routes/membershipHistory.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const PLACEHOLDER_SECRETS = new Set([
  'replace_with_64_char_random_hex_string',
  'replace_with_another_64_char_random_hex_string',
  'your_access_secret_here',
  'your_refresh_secret_here',
]);

const validateEnv = () => {
  const required = [
    ['DB_NAME', 'MYSQLDATABASE'],
    ['DB_USER', 'MYSQLUSER'],
    ['DB_PASSWORD', 'MYSQLPASSWORD'],
    ['JWT_ACCESS_SECRET'],
    ['JWT_REFRESH_SECRET'],
  ];
  const missing = required
    .filter(([primary, fallback]) => {
      const value = process.env[primary] || (fallback && process.env[fallback]);
      return !value || String(value).trim() === '';
    })
    .map(([primary]) => primary);
  if (missing.length) {
    logger.error(`Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }

  const weakSecrets = ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'].filter((key) => {
    const value = process.env[key];
    return PLACEHOLDER_SECRETS.has(value) || value.length < 32;
  });

  if (weakSecrets.length) {
    const message = `Weak/placeholder JWT secrets: ${weakSecrets.join(', ')}. Generate with: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`;
    if (process.env.NODE_ENV === 'production') {
      logger.error(message);
      process.exit(1);
    }
    logger.warn(message);
  }
};

validateEnv();

const app = express();
const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

if (process.env.NODE_ENV === 'production' || process.env.TRUST_PROXY === 'true') {
  app.set('trust proxy', 1);
}

app.use(helmet({
  contentSecurityPolicy: false,
}));

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
  : ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:5000'];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
        callback(null, true);
      } else {
        callback(new Error(`CORS blocked for origin: ${origin}`));
      }
    },
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  }),
);

app.use(
  compression({
    level: 6,
    threshold: 1024,
    filter: (req, res) => {
      if (req.headers['x-no-compression']) { return false; }
      return compression.filter(req, res);
    },
  }),
);

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

app.use(sanitizeBody);

app.use(globalLimiter);

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
} else {
  app.use(
    morgan('combined', {
      stream: { write: (msg) => logger.info(msg.trim()) },
    }),
  );
}

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'ERP API is running',
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

const API_PREFIX = '/api';

app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/customers`, customerRoutes);
app.use(`${API_PREFIX}/appointments`, appointmentRoutes);
app.use(`${API_PREFIX}/invoices`, invoiceRoutes);
app.use(`${API_PREFIX}/inventory`, inventoryRoutes);
app.use(`${API_PREFIX}/staff`, staffRoutes);
app.use(`${API_PREFIX}/services`, serviceRoutes);
app.use(`${API_PREFIX}/dashboard`, dashboardRoutes);
app.use(`${API_PREFIX}/attendance`, attendanceRoutes);
app.use(`${API_PREFIX}/permissions`, permissionsRoutes);
app.use(`${API_PREFIX}/membership-plans`, membershipPlanRoutes);

// Subscriptions routes mounted on both /subscriptions and /customers/subscriptions
app.use(`${API_PREFIX}/subscriptions`, subscriptionRoutes);
app.use(`${API_PREFIX}/customers/subscriptions`, subscriptionRoutes);

app.use(`${API_PREFIX}/enquiries`, enquiryRoutes);
app.use(`${API_PREFIX}/membership-settings`, membershipSettingRoutes);

// Dedicated Membership Sales History route
app.use(`${API_PREFIX}/membership-history`, membershipHistoryRoutes);

app.use(API_PREFIX, (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

app.get(['/login', '/login/'], (_req, res) => res.redirect(302, '/'));

const candidateDistDirs = [
  process.env.CLIENT_DIST && path.resolve(process.env.CLIENT_DIST),
  path.resolve(__dirname, '../Client/dist'),
  path.resolve(__dirname, 'Client/dist'),
  path.resolve(__dirname, '../dist'),
  path.resolve(__dirname, 'dist'),
  path.resolve(__dirname, '../public_html'),
  path.resolve(__dirname, '../../public_html'),
].filter(Boolean);

const findClientDist = () => {
  for (const dir of candidateDistDirs) {
    try {
      if (fs.existsSync(path.join(dir, 'index.html'))) {
        return dir;
      }
    } catch {
      // ignore
    }
  }
  return null;
};

const resolvedClientDist = findClientDist();
if (resolvedClientDist) {
  app.use(express.static(resolvedClientDist, { index: false, maxAge: '1h' }));
  logger.info(`Serving frontend from ${resolvedClientDist}`);
}

app.get('*', (req, res, next) => {
  if (req.path.startsWith(API_PREFIX)) {
    return next();
  }
  const dist = findClientDist();
  if (dist) {
    return res.sendFile(path.join(dist, 'index.html'));
  }
  return next();
});

app.all('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

app.use(errorHandler);

let server;

const startServer = async () => {
  try {
    // 1. Connect to DB and apply schema updates
    await connectDB();

    // 2. Start HTTP Listener immediately without blocking operations
    const onListen = () => {
      const where = process.env.LSNODE_SOCKET ? `port ${PORT}` : `${HOST}:${PORT}`;
      logger.info(`Server running in ${process.env.NODE_ENV || 'development'} mode on ${where}`);
    };

    server = process.env.LSNODE_SOCKET
      ? app.listen(PORT, onListen)
      : app.listen(PORT, HOST, onListen);

  } catch (err) {
    logger.error(`Startup Error: ${err.message}`);
    process.exit(1);
  }
};

startServer();

const gracefulShutdown = (signal) => {
  logger.warn(`${signal} received. Shutting down gracefully...`);
  if (server) {
    server.close(() => {
      logger.info('HTTP server closed');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('unhandledRejection', (err) => {
  logger.error(`Unhandled Rejection: ${err.message}`);
  if (server) {
    server.close(() => process.exit(1));
  } else {
    process.exit(1);
  }
});

export default app;