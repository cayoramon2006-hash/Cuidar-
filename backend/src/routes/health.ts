import { Router } from 'express';

export const healthRouter = Router();

// Serve para conferir se o servidor está no ar.
healthRouter.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'cuidarmais-backend',
    uptimeSeconds: Math.round(process.uptime()),
    time: new Date().toISOString(),
  });
});
