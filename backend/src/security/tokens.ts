import { createHash, randomBytes, randomUUID } from 'node:crypto';

import { jwtVerify, SignJWT } from 'jose';

import { config } from '../config';
import { getDb } from '../db/database';

const secret = new TextEncoder().encode(config.jwtSecret);
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

export type Session = { accessToken: string; refreshToken: string; expiresIn: number };

export async function signAccessToken(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${config.accessTokenMinutes}m`)
    .sign(secret);
}

// Devolve o id do usuário ou null se o token for inválido/expirado.
export async function verifyAccessToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] });
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

// Cria um par de tokens novo. O refresh token é aleatório e só o hash vai para o banco.
export async function issueSession(userId: string): Promise<Session> {
  const refreshToken = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + config.refreshTokenDays * 24 * 60 * 60 * 1000);

  getDb()
    .prepare('INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(randomUUID(), userId, sha256(refreshToken), expiresAt.toISOString(), new Date().toISOString());

  return {
    accessToken: await signAccessToken(userId),
    refreshToken,
    expiresIn: config.accessTokenMinutes * 60,
  };
}

// Troca um refresh token válido por um par novo (rotação: o antigo deixa de valer).
export async function rotateSession(refreshToken: string): Promise<{ userId: string; session: Session } | null> {
  const db = getDb();
  const row = db
    .prepare('SELECT id, user_id, expires_at, revoked_at FROM refresh_tokens WHERE token_hash = ?')
    .get(sha256(refreshToken)) as
    | { id: string; user_id: string; expires_at: string; revoked_at: string | null }
    | undefined;

  if (!row || row.revoked_at || new Date(row.expires_at) < new Date()) return null;

  db.prepare('UPDATE refresh_tokens SET revoked_at = ? WHERE id = ?').run(new Date().toISOString(), row.id);
  return { userId: row.user_id, session: await issueSession(row.user_id) };
}

export function revokeRefreshToken(refreshToken: string) {
  getDb()
    .prepare('UPDATE refresh_tokens SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL')
    .run(new Date().toISOString(), sha256(refreshToken));
}
