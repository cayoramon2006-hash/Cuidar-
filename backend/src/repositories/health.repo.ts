import { getDb } from '../db/database';

export type HealthDay = {
  date: string;
  feeling: string | null;
  sleep: string | null;
  pain: string | null;
  painWhere: string | null;
  appetite: string | null;
  energy: string | null;
  symptoms: string[];
  notes: string;
  systolic: number | null;
  diastolic: number | null;
  pulse: number | null;
  waterCups: number | null;
  weightKg: number | null;
  checkupAt: string | null;
};

// Campos que o cliente pode enviar. `undefined` = não mexe; `null` = limpa (campos opcionais).
export type HealthDayPatch = Partial<Omit<HealthDay, 'date' | 'checkupAt'>>;

type Row = {
  date: string;
  feeling: string | null;
  sleep: string | null;
  pain: string | null;
  pain_where: string | null;
  appetite: string | null;
  energy: string | null;
  symptoms: string;
  notes: string;
  systolic: number | null;
  diastolic: number | null;
  pulse: number | null;
  water_cups: number | null;
  weight_kg: number | null;
  checkup_at: string | null;
};

const toDay = (r: Row): HealthDay => ({
  date: r.date,
  feeling: r.feeling,
  sleep: r.sleep,
  pain: r.pain,
  painWhere: r.pain_where,
  appetite: r.appetite,
  energy: r.energy,
  symptoms: JSON.parse(r.symptoms) as string[],
  notes: r.notes,
  systolic: r.systolic,
  diastolic: r.diastolic,
  pulse: r.pulse,
  waterCups: r.water_cups,
  weightKg: r.weight_kg,
  checkupAt: r.checkup_at,
});

export const healthRepo = {
  get(userId: string, date: string): HealthDay | undefined {
    const row = getDb().prepare('SELECT * FROM health_days WHERE user_id = ? AND date = ?').get(userId, date) as Row | undefined;
    return row && toDay(row);
  },

  range(userId: string, from?: string, to?: string): HealthDay[] {
    const rows = getDb()
      .prepare(
        `SELECT * FROM health_days WHERE user_id = ? AND date >= ? AND date <= ?
         ORDER BY date DESC LIMIT 400`,
      )
      .all(userId, from ?? '0000-01-01', to ?? '9999-12-31') as Row[];
    return rows.map(toDay);
  },

  // Cria o registro do dia ou altera só os campos enviados. completeCheckup marca a hora de conclusão.
  upsert(userId: string, date: string, patch: HealthDayPatch, completeCheckup: boolean): HealthDay {
    const now = new Date().toISOString();
    const current = this.get(userId, date);
    const next: HealthDay = {
      date,
      feeling: null,
      sleep: null,
      pain: null,
      painWhere: null,
      appetite: null,
      energy: null,
      symptoms: [],
      notes: '',
      systolic: null,
      diastolic: null,
      pulse: null,
      waterCups: null,
      weightKg: null,
      checkupAt: null,
      ...current,
    };
    for (const [key, value] of Object.entries(patch)) {
      if (value !== undefined) (next as Record<string, unknown>)[key] = value;
    }
    if (completeCheckup) next.checkupAt = now;

    getDb()
      .prepare(
        `INSERT INTO health_days
           (user_id, date, feeling, sleep, pain, pain_where, appetite, energy, symptoms, notes,
            systolic, diastolic, pulse, water_cups, weight_kg, checkup_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (user_id, date) DO UPDATE SET
           feeling = excluded.feeling, sleep = excluded.sleep, pain = excluded.pain,
           pain_where = excluded.pain_where, appetite = excluded.appetite, energy = excluded.energy,
           symptoms = excluded.symptoms, notes = excluded.notes, systolic = excluded.systolic,
           diastolic = excluded.diastolic, pulse = excluded.pulse, water_cups = excluded.water_cups,
           weight_kg = excluded.weight_kg, checkup_at = excluded.checkup_at, updated_at = excluded.updated_at`,
      )
      .run(
        userId, date, next.feeling, next.sleep, next.pain, next.painWhere, next.appetite, next.energy,
        JSON.stringify(next.symptoms), next.notes, next.systolic, next.diastolic, next.pulse,
        next.waterCups, next.weightKg, next.checkupAt, now, now,
      );

    return this.get(userId, date) as HealthDay;
  },
};
