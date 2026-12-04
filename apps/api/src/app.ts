import cors, { type CorsOptions } from 'cors';
import express from 'express';
import helmet from 'helmet';
import pinoHttp from 'pino-http';

import { env } from './config/env';
import { AppError } from './lib/errors';
import { logger } from './lib/logger';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { resolveRequestId } from './middleware/request-id';
import { adminRouter } from './routes/admin';
import { authRouter } from './routes/auth';
import { driverRouter } from './routes/driver';
import { healthRouter } from './routes/health';
import { publicRouter } from './routes/public';

export const app = express();

app.disable('x-powered-by');

const corsOptions: CorsOptions = {
  origin(origin, callback) {
    if (!origin) {
      callback(null, true);
      return;
    }

    if (env.corsOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new AppError(403, 'CORS_ORIGIN_DENIED', 'Origen no autorizado.'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'X-CSRF-Token'],
  exposedHeaders: ['X-Request-Id'],
  maxAge: 600,
};

app.use(
  pinoHttp({
    logger,
    genReqId(req, res) {
      const id = resolveRequestId(req.headers['x-request-id']?.toString());
      res.setHeader('X-Request-Id', id);
      return id;
    },
    autoLogging: env.NODE_ENV !== 'test',
  }),
);
app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: env.JSON_BODY_LIMIT }));

app.use('/api/v1/health', healthRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/driver', driverRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1', publicRouter);

app.use(notFoundHandler);
app.use(errorHandler);
