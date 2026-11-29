import type { ErrorRequestHandler, RequestHandler } from 'express';

import { config } from '../config';
import { HttpError } from './http-error';

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({ error: `Rota não encontrada: ${req.method} ${req.originalUrl}` });
};

// Precisa dos 4 parâmetros para o Express reconhecer como tratador de erros.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }

  // JSON inválido no corpo da requisição
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: 'JSON inválido no corpo da requisição.' });
    return;
  }

  console.error(err);
  res.status(500).json({
    error: config.isProduction ? 'Erro interno do servidor.' : String(err?.message ?? err),
  });
};
