import { Router } from 'express';

import { currentUserId, requireAuth } from '../middleware/auth';
import { HttpError } from '../middleware/http-error';
import { healthRepo } from '../repositories/health.repo';
import { parse } from '../validation/parse';
import { dateField, doseRangeSchema, healthDaySchema } from '../validation/schemas';

export const healthDaysRouter = Router();
healthDaysRouter.use(requireAuth);

// Lista os registros de saúde (mais recentes primeiro). ?from=AAAA-MM-DD&to=AAAA-MM-DD
healthDaysRouter.get('/days', (req, res) => {
  const { from, to } = parse(doseRangeSchema, req.query);
  res.json(healthRepo.range(currentUserId(req), from, to));
});

healthDaysRouter.get('/days/:date', (req, res) => {
  const date = parse(dateField, req.params.date);
  const day = healthRepo.get(currentUserId(req), date);
  if (!day) throw new HttpError(404, 'Nenhum registro neste dia.');
  res.json(day);
});

// Cria ou altera só os campos enviados do dia. { completeCheckup: true } marca o check-up como concluído.
healthDaysRouter.put('/days/:date', (req, res) => {
  const userId = currentUserId(req);
  const date = parse(dateField, req.params.date);
  const { completeCheckup, ...patch } = parse(healthDaySchema, req.body);

  const merged = { ...healthRepo.get(userId, date), ...Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)) };
  if (typeof merged.systolic === 'number' && typeof merged.diastolic === 'number' && merged.systolic <= merged.diastolic) {
    throw new HttpError(400, 'A pressão máxima precisa ser maior que a mínima.');
  }

  res.json(healthRepo.upsert(userId, date, patch, completeCheckup === true));
});
