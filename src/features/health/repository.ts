// Acesso aos registros de saúde. Duas implementações com a mesma interface:
// local (AsyncStorage) e api (back-end), escolhidas pelo tipo de conta.
import { getJSON, KEYS, setJSON } from '@/lib/storage';
import { healthApiRepository } from './api-repository';
import { emptyDay, type HealthDay, type HealthPatch } from './types';

export interface HealthRepository {
  range(userId: string, from: string, to: string): Promise<HealthDay[]>;
  save(userId: string, date: string, patch: HealthPatch): Promise<HealthDay>;
}

type Store = Record<string, HealthDay>;

export const healthLocalRepository: HealthRepository = {
  async range(userId, from, to) {
    const store = await getJSON<Store>(KEYS.health(userId), {});
    return Object.values(store)
      .filter((day) => day.date >= from && day.date <= to)
      .sort((a, b) => b.date.localeCompare(a.date));
  },

  async save(userId, date, patch) {
    const store = await getJSON<Store>(KEYS.health(userId), {});
    const { completeCheckup, ...changes } = patch;
    const next: HealthDay = { ...emptyDay(date), ...store[date] };

    for (const [key, value] of Object.entries(changes)) {
      if (value !== undefined) (next as Record<string, unknown>)[key] = value;
    }
    if (completeCheckup) next.checkupAt = new Date().toISOString();

    store[date] = next;
    await setJSON(KEYS.health(userId), store);
    return next;
  },
};

export function healthRepositoryFor(source: 'local' | 'server'): HealthRepository {
  return source === 'server' ? healthApiRepository : healthLocalRepository;
}
