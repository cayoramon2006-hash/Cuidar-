import { randomUUID } from 'node:crypto';

import { getDb } from '../db/database';

export type Contact = { id: string; name: string; phone: string; kind: string; notes: string };
export type ContactInput = { name: string; phone: string; kind: string; notes: string };

type Row = Contact;
const COLUMNS = 'id, name, phone, kind, notes';

export const contactsRepo = {
  list(userId: string): Contact[] {
    return getDb()
      .prepare(`SELECT ${COLUMNS} FROM contacts WHERE user_id = ? ORDER BY name COLLATE NOCASE`)
      .all(userId) as Row[];
  },

  count(userId: string): number {
    const row = getDb().prepare('SELECT COUNT(*) AS total FROM contacts WHERE user_id = ?').get(userId) as { total: number };
    return Number(row.total);
  },

  // Sempre filtra por user_id: um usuário nunca alcança contato de outro.
  get(userId: string, id: string): Contact | undefined {
    return getDb().prepare(`SELECT ${COLUMNS} FROM contacts WHERE user_id = ? AND id = ?`).get(userId, id) as Row | undefined;
  },

  create(userId: string, input: ContactInput): Contact {
    const id = randomUUID();
    const now = new Date().toISOString();
    getDb()
      .prepare('INSERT INTO contacts (id, user_id, name, phone, kind, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, userId, input.name, input.phone, input.kind, input.notes, now, now);
    return this.get(userId, id) as Contact;
  },

  update(userId: string, id: string, changes: Partial<ContactInput>): Contact | undefined {
    const current = this.get(userId, id);
    if (!current) return undefined;

    const next = { ...current, ...changes };
    getDb()
      .prepare('UPDATE contacts SET name = ?, phone = ?, kind = ?, notes = ?, updated_at = ? WHERE id = ? AND user_id = ?')
      .run(next.name, next.phone, next.kind, next.notes, new Date().toISOString(), id, userId);
    return this.get(userId, id);
  },

  remove(userId: string, id: string): boolean {
    const result = getDb().prepare('DELETE FROM contacts WHERE id = ? AND user_id = ?').run(id, userId);
    return Number(result.changes) > 0;
  },
};
