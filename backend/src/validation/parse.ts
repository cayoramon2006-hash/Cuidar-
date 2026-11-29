import type { z } from 'zod';

import { HttpError } from '../middleware/http-error';

// Valida os dados e, se houver erro, devolve 400 com a primeira mensagem (em português).
export function parse<T extends z.ZodType>(schema: T, data: unknown): z.output<T> {
  const result = schema.safeParse(data ?? {});
  if (!result.success) {
    throw new HttpError(400, result.error.issues[0]?.message ?? 'Dados inválidos.');
  }
  return result.data;
}
