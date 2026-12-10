import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import path from 'path';
import { env } from './config/env';
import routes from './routes';
import { gzipCompression } from './middleware/compress';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
    })
  );

  const PUBLIC_READ_PREFIXES = [
    '/health',
    '/storefront/',
    '/products',
    '/categories',
    '/pages',
    '/faqs',
    '/reviews',
  ];

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: Number(process.env.API_RATE_LIMIT_MAX) || (env.nodeEnv === 'test' ? 5000 : 3000),
    skip: (req) =>
      req.method === 'GET' &&
      PUBLIC_READ_PREFIXES.some((prefix) => req.path === prefix || req.path.startsWith(prefix)),
    standardHeaders: true,
    legacyHeaders: false,
  });

  const writeLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: Number(process.env.API_RATE_LIMIT_MAX) || (env.nodeEnv === 'test' ? 2000 : 120),
    standardHeaders: true,
    legacyHeaders: false,
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.nodeEnv === 'test' ? 500 : 35,
    message: {
      success: false,
      error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts. Try again later.' },
    },
  });

  app.use('/api/v1/auth/login', authLimiter);
  app.use('/api/v1/auth/register', authLimiter);
  app.use('/api/v1/admin/auth/login', authLimiter);
  app.use('/api/v1/contact', writeLimiter);
  app.use('/api/v1/newsletter/subscribe', writeLimiter);
  app.use('/api/v1/reviews', (req, res, next) =>
    req.method === 'POST' ? writeLimiter(req, res, next) : next()
  );
  app.use('/api/v1', apiLimiter);

  app.use(gzipCompression);

  app.use(
    express.json({
      limit: '2mb',
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());
  app.use(mongoSanitize());

  if (env.nodeEnv === 'development') {
    app.use(morgan('dev'));
  }

  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));
  app.use('/api/v1', routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
