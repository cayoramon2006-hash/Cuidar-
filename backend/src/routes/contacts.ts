import { Router } from 'express';

import { currentUserId, requireAuth } from '../middleware/auth';
import { HttpError } from '../middleware/http-error';
import { contactsRepo } from '../repositories/contacts.repo';
import { parse } from '../validation/parse';
import { createContactSchema, MAX_CONTACTS, updateContactSchema } from '../validation/schemas';

export const contactsRouter = Router();
contactsRouter.use(requireAuth);

function findOr404(userId: string, id: string) {
  const contact = contactsRepo.get(userId, id);
  if (!contact) throw new HttpError(404, 'Contato não encontrado.');
  return contact;
}

contactsRouter.get('/', (req, res) => {
  res.json(contactsRepo.list(currentUserId(req)));
});

contactsRouter.get('/:id', (req, res) => {
  res.json(findOr404(currentUserId(req), req.params.id));
});

contactsRouter.post('/', (req, res) => {
  const userId = currentUserId(req);
  const input = parse(createContactSchema, req.body);

  if (contactsRepo.count(userId) >= MAX_CONTACTS) {
    throw new HttpError(400, `Você já tem ${MAX_CONTACTS} contatos. Exclua algum para adicionar outro.`);
  }

  res.status(201).json(contactsRepo.create(userId, { ...input, notes: input.notes ?? '' }));
});

contactsRouter.patch('/:id', (req, res) => {
  const userId = currentUserId(req);
  const changes = parse(updateContactSchema, req.body);
  const updated = contactsRepo.update(userId, req.params.id, changes);
  if (!updated) throw new HttpError(404, 'Contato não encontrado.');
  res.json(updated);
});

contactsRouter.delete('/:id', (req, res) => {
  if (!contactsRepo.remove(currentUserId(req), req.params.id)) throw new HttpError(404, 'Contato não encontrado.');
  res.status(204).send();
});
