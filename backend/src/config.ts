// Configurações lidas de variáveis de ambiente (arquivo .env, se existir).
import fs from 'node:fs';
import path from 'node:path';

function loadEnvFile() {
  const file = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(file)) return;

  for (const line of fs.readFileSync(file, 'utf-8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const index = trimmed.indexOf('=');
    if (index === -1) continue;

    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim().replace(/^["']|["']$/g, '');

    // Variáveis já definidas no sistema têm prioridade sobre o .env.
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvFile();

const isProduction = process.env.NODE_ENV === 'production';

// Em produção o segredo do JWT é obrigatório. Em desenvolvimento usamos um valor fixo
// (apenas para facilitar os testes; nunca use este valor num servidor publicado).
const DEV_SECRET = 'segredo-somente-para-desenvolvimento-troque-em-producao';
if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('Defina a variável JWT_SECRET (mínimo de 32 caracteres) para rodar em produção.');
}

export const config = {
  port: Number(process.env.PORT ?? 3333),
  corsOrigin: (process.env.CORS_ORIGIN ?? '*')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  isProduction,
  isTest: process.env.NODE_ENV === 'test',
  jwtSecret: process.env.JWT_SECRET ?? DEV_SECRET,
  databasePath: process.env.DATABASE_PATH ?? path.resolve(process.cwd(), 'data', 'cuidarmais.db'),
  accessTokenMinutes: 15,
  refreshTokenDays: 30,
};
