import { createServer } from 'node:http';

import { app } from './app';
import { env } from './config/env';
import { pool } from './db/pool';
import { logger } from './lib/logger';
import { initRealtime, stopRealtime } from './realtime/socket';

const server = createServer(app);

initRealtime(server);

server.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, 'RutaRikuy API iniciada');
});

function shutdown(signal: string) {
  logger.info({ signal }, 'Cerrando servidor');
  stopRealtime();

  server.close(() => {
    void pool.end().finally(() => {
      process.exit();
    });
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
