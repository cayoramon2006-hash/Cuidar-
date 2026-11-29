import { getJSON, KEYS } from '@/lib/storage';
import { apiRequest, ApiError } from '@/services/api/client';
import type { ContactsRepository } from './repository';
import { onlyDigits, type Contact, type ContactInput } from './types';

// Sem conexão: leva os últimos contatos salvos para o app continuar mostrando algo.
export class ContactsOfflineError extends Error {
  constructor(public readonly cached: Contact[]) {
    super('Sem conexão com o servidor.');
    this.name = 'ContactsOfflineError';
  }
}

const body = (input: ContactInput) => ({
  name: input.name.trim(),
  phone: onlyDigits(input.phone),
  kind: input.kind,
  notes: input.notes.trim(),
});

export const contactsApiRepository: ContactsRepository = {
  async list(userId) {
    try {
      return await apiRequest<Contact[]>('/api/v1/contacts');
    } catch (error) {
      if (error instanceof ApiError && error.isNetwork) {
        throw new ContactsOfflineError(await getJSON<Contact[]>(KEYS.contactsCache(userId), []));
      }
      throw error;
    }
  },

  create: (_userId, input) => apiRequest<Contact>('/api/v1/contacts', { method: 'POST', json: body(input) }),

  update: (_userId, id, input) => apiRequest<Contact>(`/api/v1/contacts/${id}`, { method: 'PATCH', json: body(input) }),

  async remove(_userId, id) {
    await apiRequest<null>(`/api/v1/contacts/${id}`, { method: 'DELETE' });
  },
};
