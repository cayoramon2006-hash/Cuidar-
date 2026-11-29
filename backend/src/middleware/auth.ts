import type { Request, RequestHandler } from 'express';

import { usersRepo } from '../repositories/users.repo';
import { verifyAccessToken } from '../security/tokens';
import { HttpError } from './http-error';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

// Exige "Authorization: Bearer <accessToken>" e coloca o id do usuário em req.userId.
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const userId = token ? await verifyAccessToken(token) : null;

  if (!userId || !usersRepo.findById(userId)) {
    throw new HttpError(401, 'Não autenticado. Entre novamente.');
  }

  req.userId = userId;
  next();
};

export function currentUserId(req: Request): string {
  if (!req.userId) throw new HttpError(401, 'Não autenticado. Entre novamente.');
  return req.userId;
}
