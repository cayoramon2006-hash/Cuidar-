// Camada de acesso aos dados de remédios. Há duas implementações com a MESMA interface:
//  • local — AsyncStorage no aparelho (contas "neste aparelho", funciona offline);
//  • api   — back-end (contas "no servidor"), em api-repository.ts.
// As telas e o contexto não sabem qual está em uso.
import { getJSON, KEYS, setJSON } from '@/lib/storage';
import { apiMedicinesRepository } from './api-repository';
import type { Medicine, MedicineInput } from './types';

export interface MedicinesRepository {
  list(userId: string): Promise<Medicine[]>;
  create(userId: string, input: MedicineInput): Promise<Medicine>;
  update(userId: string, id: string, input: MedicineInput): Promise<Medicine>;
  remove(userId: string, id: string): Promise<void>;
  // Marca (taken = true) ou desfaz (taken = false) a dose de uma data (AAAA-MM-DD).
  setTaken(userId: string, id: string, date: string, taken: boolean): Promise<Medicine>;
}

export const cleanInput = (input: MedicineInput): MedicineInput => ({
  name: input.name.trim(),
  dose: input.dose.trim(),
  time: input.time,
  notes: input.notes.trim(),
});

async function load(userId: string) {
  return getJSON<Medicine[]>(KEYS.medicines(userId), []);
}

function save(userId: string, list: Medicine[]) {
  return setJSON(KEYS.medicines(userId), list);
}

function findOrThrow(list: Medicine[], id: string) {
  const index = list.findIndex((m) => m.id === id);
  if (index === -1) throw new Error('Remédio não encontrado.');
  return index;
}

export const localMedicinesRepository: MedicinesRepository = {
  list: load,

  async create(userId, input) {
    const list = await load(userId);
    const medicine: Medicine = {
      id: `m_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      ...cleanInput(input),
      lastTakenOn: null,
    };
    await save(userId, [...list, medicine]);
    return medicine;
  },

  async update(userId, id, input) {
    const list = await load(userId);
    const index = findOrThrow(list, id);
    const updated = { ...list[index], ...cleanInput(input) };
    list[index] = updated;
    await save(userId, list);
    return updated;
  },

  async remove(userId, id) {
    const list = await load(userId);
    await save(userId, list.filter((m) => m.id !== id));
  },

  async setTaken(userId, id, date, taken) {
    const list = await load(userId);
    const index = findOrThrow(list, id);
    const current = list[index];
    list[index] = { ...current, lastTakenOn: taken ? date : current.lastTakenOn === date ? null : current.lastTakenOn };
    await save(userId, list);
    return list[index];
  },
};

export function medicinesRepositoryFor(source: 'local' | 'server'): MedicinesRepository {
  return source === 'server' ? apiMedicinesRepository : localMedicinesRepository;
}
