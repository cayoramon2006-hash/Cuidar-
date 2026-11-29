import { Router } from 'express';

import { currentUserId, requireAuth } from '../middleware/auth';
import { HttpError } from '../middleware/http-error';
import { medicinesRepo } from '../repositories/medicines.repo';
import { parse } from '../validation/parse';
import {
  createMedicineSchema,
  dateField,
  doseRangeSchema,
  markDoseSchema,
  updateMedicineSchema,
} from '../validation/schemas';

export const medicinesRouter = Router();
medicinesRouter.use(requireAuth);

function findOr404(userId: string, id: string) {
  const medicine = medicinesRepo.get(userId, id);
  if (!medicine) throw new HttpError(404, 'Remédio não encontrado.');
  return medicine;
}

const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

medicinesRouter.get('/', (req, res) => {
  res.json(medicinesRepo.list(currentUserId(req)));
});

medicinesRouter.post('/', (req, res) => {
  const input = parse(createMedicineSchema, req.body);
  res.status(201).json(medicinesRepo.create(currentUserId(req), { ...input, notes: input.notes ?? '' }));
});

medicinesRouter.get('/:id', (req, res) => {
  res.json(findOr404(currentUserId(req), req.params.id));
});

medicinesRouter.patch('/:id', (req, res) => {
  const userId = currentUserId(req);
  const changes = parse(updateMedicineSchema, req.body);
  const updated = medicinesRepo.update(userId, req.params.id, changes);
  if (!updated) throw new HttpError(404, 'Remédio não encontrado.');
  res.json(updated);
});

medicinesRouter.delete('/:id', (req, res) => {
  if (!medicinesRepo.remove(currentUserId(req), req.params.id)) throw new HttpError(404, 'Remédio não encontrado.');
  res.status(204).send();
});

// ── Doses (histórico de "tomado") ───────────────────────────────────────────
// A data vem do app (dia local do usuário). Sem data, usa o dia atual do servidor.
medicinesRouter.post('/:id/doses', (req, res) => {
  const userId = currentUserId(req);
  const medicine = findOr404(userId, req.params.id);
  const { date } = parse(markDoseSchema, req.body);

  medicinesRepo.markTaken(medicine.id, date ?? localToday());
  res.json(findOr404(userId, medicine.id));
});

medicinesRouter.delete('/:id/doses/:date', (req, res) => {
  const userId = currentUserId(req);
  const medicine = findOr404(userId, req.params.id);
  const date = parse(dateField, req.params.date);

  medicinesRepo.unmarkTaken(medicine.id, date);
  res.json(findOr404(userId, medicine.id));
});

medicinesRouter.get('/:id/doses', (req, res) => {
  const medicine = findOr404(currentUserId(req), req.params.id);
  const { from, to } = parse(doseRangeSchema, req.query);
  res.json(medicinesRepo.doses(medicine.id, from, to));
});
