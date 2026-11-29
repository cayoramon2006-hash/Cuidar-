import { randomUUID } from 'node:crypto';

import { getDb } from '../db/database';

export type Medicine = {
  id: string;
  name: string;
  dose: string;
  time: string;
  notes: string;
  lastTakenOn: string | null;
};
export type MedicineInput = { name: string; dose: string; time: string; notes: string };
export type Dose = { takenOn: string; takenAt: string };

type Row = { id: string; name: string; dose: string; time: string; notes: string; last_taken_on: string | null };

const SELECT = `
  SELECT m.id, m.name, m.dose, m.time, m.notes,
         (SELECT MAX(d.taken_on) FROM doses d WHERE d.medicine_id = m.id) AS last_taken_on
  FROM medicines m`;

const toMedicine = (r: Row): Medicine => ({
  id: r.id,
  name: r.name,
  dose: r.dose,
  time: r.time,
  notes: r.notes,
  lastTakenOn: r.last_taken_on,
});

export const medicinesRepo = {
  list(userId: string): Medicine[] {
    const rows = getDb().prepare(`${SELECT} WHERE m.user_id = ? ORDER BY m.time, m.name`).all(userId) as Row[];
    return rows.map(toMedicine);
  },

  // Sempre filtra por user_id: um usuário nunca alcança remédio de outro.
  get(userId: string, id: string): Medicine | undefined {
    const row = getDb().prepare(`${SELECT} WHERE m.user_id = ? AND m.id = ?`).get(userId, id) as Row | undefined;
    return row && toMedicine(row);
  },

  create(userId: string, input: MedicineInput): Medicine {
    const id = randomUUID();
    const now = new Date().toISOString();
    getDb()
      .prepare(
        'INSERT INTO medicines (id, user_id, name, dose, time, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .run(id, userId, input.name, input.dose, input.time, input.notes, now, now);
    return this.get(userId, id) as Medicine;
  },

  update(userId: string, id: string, changes: Partial<MedicineInput>): Medicine | undefined {
    const current = this.get(userId, id);
    if (!current) return undefined;

    const next = { ...current, ...changes };
    getDb()
      .prepare('UPDATE medicines SET name = ?, dose = ?, time = ?, notes = ?, updated_at = ? WHERE id = ? AND user_id = ?')
      .run(next.name, next.dose, next.time, next.notes, new Date().toISOString(), id, userId);
    return this.get(userId, id);
  },

  remove(userId: string, id: string): boolean {
    const result = getDb().prepare('DELETE FROM medicines WHERE id = ? AND user_id = ?').run(id, userId);
    return Number(result.changes) > 0;
  },

  // Registrar a mesma data duas vezes não duplica (UNIQUE + INSERT OR IGNORE).
  markTaken(medicineId: string, takenOn: string): void {
    getDb()
      .prepare('INSERT OR IGNORE INTO doses (medicine_id, taken_on, taken_at) VALUES (?, ?, ?)')
      .run(medicineId, takenOn, new Date().toISOString());
  },

  unmarkTaken(medicineId: string, takenOn: string): void {
    getDb().prepare('DELETE FROM doses WHERE medicine_id = ? AND taken_on = ?').run(medicineId, takenOn);
  },

  doses(medicineId: string, from?: string, to?: string): Dose[] {
    const rows = getDb()
      .prepare(
        `SELECT taken_on, taken_at FROM doses
         WHERE medicine_id = ? AND taken_on >= ? AND taken_on <= ?
         ORDER BY taken_on DESC LIMIT 366`,
      )
      .all(medicineId, from ?? '0000-01-01', to ?? '9999-12-31') as { taken_on: string; taken_at: string }[];
    return rows.map((r) => ({ takenOn: r.taken_on, takenAt: r.taken_at }));
  },
};
