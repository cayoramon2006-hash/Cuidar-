import { getJSON, KEYS } from '@/lib/storage';
import { apiRequest, ApiError } from '@/services/api/client';
import type { MedicinesRepository } from './repository';
import type { Medicine, MedicineInput } from './types';

// Lançado quando não há conexão: leva a última lista salva para o app continuar mostrando algo.
export class OfflineError extends Error {
  constructor(public readonly cached: Medicine[]) {
    super('Sem conexão com o servidor.');
    this.name = 'OfflineError';
  }
}

const body = (input: MedicineInput) => ({
  name: input.name.trim(),
  dose: input.dose.trim(),
  time: input.time,
  notes: input.notes.trim(),
});

// O usuário é identificado pelo token, por isso o parâmetro userId não é usado nas chamadas.
export const apiMedicinesRepository: MedicinesRepository = {
  async list(userId) {
    try {
      return await apiRequest<Medicine[]>('/api/v1/medicines');
    } catch (error) {
      if (error instanceof ApiError && error.isNetwork) {
        throw new OfflineError(await getJSON<Medicine[]>(KEYS.medicinesCache(userId), []));
      }
      throw error;
    }
  },

  create: (_userId, input) => apiRequest<Medicine>('/api/v1/medicines', { method: 'POST', json: body(input) }),

  update: (_userId, id, input) =>
    apiRequest<Medicine>(`/api/v1/medicines/${id}`, { method: 'PATCH', json: body(input) }),

  async remove(_userId, id) {
    await apiRequest<null>(`/api/v1/medicines/${id}`, { method: 'DELETE' });
  },

  setTaken: (_userId, id, date, taken) =>
    taken
      ? apiRequest<Medicine>(`/api/v1/medicines/${id}/doses`, { method: 'POST', json: { date } })
      : apiRequest<Medicine>(`/api/v1/medicines/${id}/doses/${date}`, { method: 'DELETE' }),
};
