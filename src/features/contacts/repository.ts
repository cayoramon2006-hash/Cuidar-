// Acesso aos contatos: local (AsyncStorage) ou servidor, conforme o tipo de conta.
import { getJSON, KEYS, setJSON } from '@/lib/storage';
import { contactsApiRepository } from './api-repository';
import { onlyDigits, type Contact, type ContactInput } from './types';

export interface ContactsRepository {
  list(userId: string): Promise<Contact[]>;
  create(userId: string, input: ContactInput): Promise<Contact>;
  update(userId: string, id: string, input: ContactInput): Promise<Contact>;
  remove(userId: string, id: string): Promise<void>;
}

export const cleanContact = (input: ContactInput): ContactInput => ({
  name: input.name.trim(),
  phone: onlyDigits(input.phone),
  kind: input.kind,
  notes: input.notes.trim(),
});

const load = (userId: string) => getJSON<Contact[]>(KEYS.contacts(userId), []);
const save = (userId: string, list: Contact[]) => setJSON(KEYS.contacts(userId), list);

export const contactsLocalRepository: ContactsRepository = {
  list: load,

  async create(userId, input) {
    const list = await load(userId);
    const contact: Contact = {
      id: `c_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      ...cleanContact(input),
    };
    await save(userId, [...list, contact]);
    return contact;
  },

  async update(userId, id, input) {
    const list = await load(userId);
    const index = list.findIndex((c) => c.id === id);
    if (index === -1) throw new Error('Contato não encontrado.');
    list[index] = { ...list[index], ...cleanContact(input) };
    await save(userId, list);
    return list[index];
  },

  async remove(userId, id) {
    await save(userId, (await load(userId)).filter((c) => c.id !== id));
  },
};

export function contactsRepositoryFor(source: 'local' | 'server'): ContactsRepository {
  return source === 'server' ? contactsApiRepository : contactsLocalRepository;
}
