import pg from 'pg';

import { env } from '../config/env';
import { logger } from '../lib/logger';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
});

pool.on('error', (error) => {
  logger.error({ err: error }, 'Error inesperado del pool PostgreSQL');
});
