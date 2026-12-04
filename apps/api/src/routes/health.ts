import { Router } from 'express';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'rutarikuy-api',
    version: '0.1.0',
    timestamp: new Date().toISOString(),
  });
});
