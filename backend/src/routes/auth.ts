import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';

import { config } from '../config';
import { HttpError } from '../middleware/http-error';
import { usersRepo } from '../repositories/users.repo';
import { hashPassword, verifyPassword } from '../security/password';
import { issueSession, revokeRefreshToken, rotateSession } from '../security/tokens';
import { parse } from '../validation/parse';
import { loginSchema, refreshSchema, registerSchema } from '../validation/schemas';

export const authRouter = Router();

// Limita tentativas de login/cadastro (proteção básica contra força bruta).
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.isTest ? 10_000 : 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Muitas tentativas. Tente novamente em alguns minutos.' },
});

const publicUser = ({ id, name, email }: { id: string; name: string; email: string }) => ({ id, name, email });

authRouter.post('/register', limiter, async (req, res) => {
  const { name, email, password } = parse(registerSchema, req.body);

  if (usersRepo.findByEmail(email)) throw new HttpError(409, 'Já existe uma conta com este e-mail.');

  const user = usersRepo.create({ name, email, passwordHash: await hashPassword(password) });
  res.status(201).json({ user: publicUser(user), ...(await issueSession(user.id)) });
});

authRouter.post('/login', limiter, async (req, res) => {
  const { email, password } = parse(loginSchema, req.body);
  const user = usersRepo.findByEmail(email);

  // Mesma mensagem e tempo parecido para e-mail inexistente e senha errada.
  const valid = user
    ? await verifyPassword(password, user.passwordHash)
    : (await hashPassword(password), false);
  if (!user || !valid) throw new HttpError(401, 'E-mail ou senha incorretos.');

  res.json({ user: publicUser(user), ...(await issueSession(user.id)) });
});

authRouter.post('/refresh', limiter, async (req, res) => {
  const { refreshToken } = parse(refreshSchema, req.body);
  const rotated = await rotateSession(refreshToken);
  const user = rotated && usersRepo.findById(rotated.userId);
  if (!rotated || !user) throw new HttpError(401, 'Sessão expirada. Entre novamente.');

  res.json({ user: publicUser(user), ...rotated.session });
});

authRouter.post('/logout', (req, res) => {
  const { refreshToken } = parse(refreshSchema, req.body);
  revokeRefreshToken(refreshToken);
  res.status(204).send();
});
