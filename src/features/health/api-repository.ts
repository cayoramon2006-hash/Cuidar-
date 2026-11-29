import { getJSON, KEYS } from '@/lib/storage';
import { apiRequest, ApiError } from '@/services/api/client';
import type { HealthRepository } from './repository';
import type { HealthDay } from './types';

// Sem conexão: leva os últimos dados salvos para o app continuar mostrando algo.
export class HealthOfflineError extends Error {
  constructor(public readonly cached: HealthDay[]) {
    super('Sem conexão com o servidor.');
    this.name = 'HealthOfflineError';
  }
}

export const healthApiRepository: HealthRepository = {
  async range(userId, from, to) {
    try {
      return await apiRequest<HealthDay[]>(`/api/v1/health/days?from=${from}&to=${to}`);
    } catch (error) {
      if (error instanceof ApiError && error.isNetwork) {
        throw new HealthOfflineError(await getJSON<HealthDay[]>(KEYS.healthCache(userId), []));
      }
      throw error;
    }
  },

  save: (_userId, date, patch) => apiRequest<HealthDay>(`/api/v1/health/days/${date}`, { method: 'PUT', json: patch }),
};
