import pino from 'pino';

import { env } from '../config/env';

const level = env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL;

export const logger = pino({
  level,
  base: {
    service: 'rutarikuy-api',
    environment: env.NODE_ENV,
  },
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      'password',
      'token',
      'accessToken',
      'refreshToken',
    ],
    censor: '[REDACTED]',
  },
});
