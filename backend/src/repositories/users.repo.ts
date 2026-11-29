import { randomUUID } from 'node:crypto';

import { getDb } from '../db/database';

export type User = { id: string; name: string; email: string; createdAt: string };
export type UserWithHash = User & { passwordHash: string };

type Row = { id: string; name: string; email: string; password_hash: string; created_at: string };

const toUser = (r: Row): User => ({ id: r.id, name: r.name, email: r.email, createdAt: r.created_at });
const toUserWithHash = (r: Row): UserWithHash => ({ ...toUser(r), passwordHash: r.password_hash });

export const usersRepo = {
  create(input: { name: string; email: string; passwordHash: string }): User {
    const row: Row = {
      id: randomUUID(),
      name: input.name,
      email: input.email,
      password_hash: input.passwordHash,
      created_at: new Date().toISOString(),
    };
    getDb()
      .prepare('INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(row.id, row.name, row.email, row.password_hash, row.created_at);
    return toUser(row);
  },

  findByEmail(email: string): UserWithHash | undefined {
    const row = getDb().prepare('SELECT * FROM users WHERE email = ?').get(email) as Row | undefined;
    return row && toUserWithHash(row);
  },

  findById(id: string): UserWithHash | undefined {
    const row = getDb().prepare('SELECT * FROM users WHERE id = ?').get(id) as Row | undefined;
    return row && toUserWithHash(row);
  },

  updateName(id: string, name: string): void {
    getDb().prepare('UPDATE users SET name = ? WHERE id = ?').run(name, id);
  },

  // Apaga o usuário e, em cascata, remédios, doses e sessões (LGPD: direito de exclusão).
  remove(id: string): void {
    getDb().prepare('DELETE FROM users WHERE id = ?').run(id);
  },
};
