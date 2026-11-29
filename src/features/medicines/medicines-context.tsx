import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useAuth } from '@/features/auth/auth-context';
import { minutesNow, minutesOf, todayKey } from '@/lib/dates';
import { setJSON, KEYS } from '@/lib/storage';
import { OfflineError } from './api-repository';
import { medicinesRepositoryFor } from './repository';
import type { Medicine, MedicineInput } from './types';

type Action = Promise<{ ok: true } | { ok: false; error: string }>;

type MedicinesValue = {
  medicines: Medicine[];
  loading: boolean;
  offline: boolean; // true = sem conexão com o servidor; mostrando os últimos dados salvos
  reload: () => void;
  add: (input: MedicineInput) => Action;
  edit: (id: string, input: MedicineInput) => Action;
  remove: (id: string) => Action;
  toggleTaken: (id: string) => Action;
  isTakenToday: (medicine: Medicine) => boolean;
  nextPending: () => Medicine | null;
};

const MedicinesContext = createContext<MedicinesValue | null>(null);
const FAILED = { ok: false, error: 'Não foi possível salvar agora. Tente novamente.' } as const;
const failure = (error: unknown) => ({
  ok: false as const,
  error: error instanceof Error && error.message ? error.message : FAILED.error,
});

const byTime = (a: Medicine, b: Medicine) => a.time.localeCompare(b.time);

export function MedicinesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const source = user?.source ?? 'local';
  const repo = useMemo(() => medicinesRepositoryFor(source), [source]);

  const [data, setData] = useState<{ userId: string | null; items: Medicine[]; offline: boolean }>({
    userId: null,
    items: [],
    offline: false,
  });
  const [reloadKey, setReloadKey] = useState(0);

  // Só usa a lista carregada se ela pertence ao usuário atual (evita mostrar dados de outra conta).
  const list = useMemo(() => (data.userId === userId ? data.items : []), [data, userId]);
  const loading = userId !== null && data.userId !== userId;
  const offline = data.userId === userId && data.offline;

  const setList = useCallback((update: (current: Medicine[]) => Medicine[]) => {
    setData((current) => ({ ...current, items: update(current.items) }));
  }, []);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    repo
      .list(userId)
      .then((items) => active && setData({ userId, items: [...items].sort(byTime), offline: false }))
      .catch((error) => {
        if (!active) return;
        const cached = error instanceof OfflineError ? error.cached : [];
        setData({ userId, items: [...cached].sort(byTime), offline: error instanceof OfflineError });
      });

    return () => {
      active = false;
    };
  }, [userId, repo, reloadKey]);

  // Contas do servidor: guarda uma cópia para mostrar quando ficar sem conexão.
  useEffect(() => {
    if (userId && source === 'server' && data.userId === userId && !data.offline) {
      setJSON(KEYS.medicinesCache(userId), data.items).catch(() => {});
    }
  }, [userId, source, data]);

  const isTakenToday = useCallback((m: Medicine) => m.lastTakenOn === todayKey(), []);

  const add = useCallback<MedicinesValue['add']>(
    async (input) => {
      if (!userId) return FAILED;
      try {
        const created = await repo.create(userId, input);
        setList((cur) => [...cur, created].sort(byTime));
        return { ok: true };
      } catch (error) {
        return failure(error);
      }
    },
    [userId, repo, setList],
  );

  const edit = useCallback<MedicinesValue['edit']>(
    async (id, input) => {
      if (!userId) return FAILED;
      try {
        const updated = await repo.update(userId, id, input);
        setList((cur) => cur.map((m) => (m.id === id ? updated : m)).sort(byTime));
        return { ok: true };
      } catch (error) {
        return failure(error);
      }
    },
    [userId, repo, setList],
  );

  const remove = useCallback<MedicinesValue['remove']>(
    async (id) => {
      if (!userId) return FAILED;
      try {
        await repo.remove(userId, id);
        setList((cur) => cur.filter((m) => m.id !== id));
        return { ok: true };
      } catch (error) {
        return failure(error);
      }
    },
    [userId, repo, setList],
  );

  const toggleTaken = useCallback<MedicinesValue['toggleTaken']>(
    async (id) => {
      if (!userId) return FAILED;
      const current = list.find((m) => m.id === id);
      if (!current) return FAILED;

      try {
        const today = todayKey();
        const updated = await repo.setTaken(userId, id, today, current.lastTakenOn !== today);
        setList((cur) => cur.map((m) => (m.id === id ? updated : m)));
        return { ok: true };
      } catch (error) {
        return failure(error);
      }
    },
    [userId, repo, list, setList],
  );

  // Próximo remédio ainda não tomado hoje: o primeiro horário a partir de agora;
  // se todos os pendentes já passaram, o mais antigo (atrasado).
  const nextPending = useCallback(() => {
    const pending = list.filter((m) => !isTakenToday(m));
    if (pending.length === 0) return null;
    const now = minutesNow();
    return pending.find((m) => minutesOf(m.time) >= now) ?? pending[0];
  }, [list, isTakenToday]);

  const value = useMemo(
    () => ({ medicines: list, loading, offline, reload, add, edit, remove, toggleTaken, isTakenToday, nextPending }),
    [list, loading, offline, reload, add, edit, remove, toggleTaken, isTakenToday, nextPending],
  );

  return <MedicinesContext.Provider value={value}>{children}</MedicinesContext.Provider>;
}

export function useMedicines(): MedicinesValue {
  const value = useContext(MedicinesContext);
  if (!value) throw new Error('useMedicines precisa estar dentro de MedicinesProvider.');
  return value;
}
