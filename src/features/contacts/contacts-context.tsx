import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useAuth } from '@/features/auth/auth-context';
import { KEYS, setJSON } from '@/lib/storage';
import { ContactsOfflineError } from './api-repository';
import { contactsRepositoryFor } from './repository';
import { MAX_CONTACTS, type Contact, type ContactInput } from './types';

type Result = { ok: true } | { ok: false; error: string };
const FAILED = 'Não foi possível salvar agora. Tente novamente.';
const failure = (error: unknown): Result => ({
  ok: false,
  error: error instanceof Error && error.message ? error.message : FAILED,
});

type ContactsValue = {
  contacts: Contact[];
  loading: boolean;
  offline: boolean;
  reload: () => void;
  add: (input: ContactInput) => Promise<Result>;
  edit: (id: string, input: ContactInput) => Promise<Result>;
  remove: (id: string) => Promise<Result>;
};

const ContactsContext = createContext<ContactsValue | null>(null);
const byName = (a: Contact, b: Contact) => a.name.localeCompare(b.name, 'pt-BR');

export function ContactsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const source = user?.source ?? 'local';
  const repo = useMemo(() => contactsRepositoryFor(source), [source]);

  const [data, setData] = useState<{ userId: string | null; items: Contact[]; offline: boolean }>({
    userId: null,
    items: [],
    offline: false,
  });
  const [reloadKey, setReloadKey] = useState(0);

  const contacts = useMemo(() => (data.userId === userId ? data.items : []), [data, userId]);
  const loading = userId !== null && data.userId !== userId;
  const offline = data.userId === userId && data.offline;
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  const setItems = useCallback((update: (current: Contact[]) => Contact[]) => {
    setData((current) => ({ ...current, items: update(current.items).sort(byName) }));
  }, []);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    repo
      .list(userId)
      .then((items) => active && setData({ userId, items: [...items].sort(byName), offline: false }))
      .catch((error) => {
        if (!active) return;
        const cached = error instanceof ContactsOfflineError ? error.cached : [];
        setData({ userId, items: [...cached].sort(byName), offline: error instanceof ContactsOfflineError });
      });

    return () => {
      active = false;
    };
  }, [userId, repo, reloadKey]);

  // Contas do servidor: guarda uma cópia para mostrar quando ficar sem conexão.
  useEffect(() => {
    if (userId && source === 'server' && data.userId === userId && !data.offline) {
      setJSON(KEYS.contactsCache(userId), data.items).catch(() => {});
    }
  }, [userId, source, data]);

  const add = useCallback<ContactsValue['add']>(
    async (input) => {
      if (!userId) return { ok: false, error: FAILED };
      if (contacts.length >= MAX_CONTACTS) {
        return { ok: false, error: `Você já tem ${MAX_CONTACTS} contatos. Exclua algum para adicionar outro.` };
      }
      try {
        const created = await repo.create(userId, input);
        setItems((cur) => [...cur, created]);
        return { ok: true };
      } catch (error) {
        return failure(error);
      }
    },
    [userId, repo, contacts.length, setItems],
  );

  const edit = useCallback<ContactsValue['edit']>(
    async (id, input) => {
      if (!userId) return { ok: false, error: FAILED };
      try {
        const updated = await repo.update(userId, id, input);
        setItems((cur) => cur.map((c) => (c.id === id ? updated : c)));
        return { ok: true };
      } catch (error) {
        return failure(error);
      }
    },
    [userId, repo, setItems],
  );

  const remove = useCallback<ContactsValue['remove']>(
    async (id) => {
      if (!userId) return { ok: false, error: FAILED };
      try {
        await repo.remove(userId, id);
        setItems((cur) => cur.filter((c) => c.id !== id));
        return { ok: true };
      } catch (error) {
        return failure(error);
      }
    },
    [userId, repo, setItems],
  );

  const value = useMemo(
    () => ({ contacts, loading, offline, reload, add, edit, remove }),
    [contacts, loading, offline, reload, add, edit, remove],
  );

  return <ContactsContext.Provider value={value}>{children}</ContactsContext.Provider>;
}

export function useContacts(): ContactsValue {
  const value = useContext(ContactsContext);
  if (!value) throw new Error('useContacts precisa estar dentro de ContactsProvider.');
  return value;
}
