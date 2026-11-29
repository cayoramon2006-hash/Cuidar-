import { Router } from 'express';

import { currentUserId, requireAuth } from '../middleware/auth';
import { HttpError } from '../middleware/http-error';
import { contactsRepo } from '../repositories/contacts.repo';
import { healthRepo } from '../repositories/health.repo';
import { medicinesRepo } from '../repositories/medicines.repo';
import { usersRepo } from '../repositories/users.repo';
import { verifyPassword } from '../security/password';
import { parse } from '../validation/parse';
import { deleteMeSchema, updateMeSchema } from '../validation/schemas';

export const meRouter = Router();
meRouter.use(requireAuth);

function loadUser(id: string) {
  const user = usersRepo.findById(id);
  if (!user) throw new HttpError(401, 'Não autenticado. Entre novamente.');
  return user;
}

const publicUser = (u: { id: string; name: string; email: string; createdAt: string }) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  createdAt: u.createdAt,
});

meRouter.get('/', (req, res) => {
  res.json(publicUser(loadUser(currentUserId(req))));
});

meRouter.patch('/', (req, res) => {
  const id = currentUserId(req);
  const { name } = parse(updateMeSchema, req.body);
  usersRepo.updateName(id, name);
  res.json(publicUser(loadUser(id)));
});

// LGPD: o titular pode baixar todos os seus dados.
meRouter.get('/export', (req, res) => {
  const id = currentUserId(req);
  const user = loadUser(id);
  const medicines = medicinesRepo.list(id).map((m) => ({ ...m, doses: medicinesRepo.doses(m.id) }));
  res.json({ exportedAt: new Date().toISOString(), user: publicUser(user), medicines, healthDays: healthRepo.range(id), contacts: contactsRepo.list(id) });
});

// LGPD: o titular pode apagar a conta e tudo o que está ligado a ela.
meRouter.delete('/', async (req, res) => {
  const id = currentUserId(req);
  const { password } = parse(deleteMeSchema, req.body);
  if (!(await verifyPassword(password, loadUser(id).passwordHash))) {
    throw new HttpError(401, 'Senha incorreta.');
  }
  usersRepo.remove(id);
  res.status(204).send();
});
