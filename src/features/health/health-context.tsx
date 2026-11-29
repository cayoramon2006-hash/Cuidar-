import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useAuth } from '@/features/auth/auth-context';
import { todayKey } from '@/lib/dates';
import { KEYS, setJSON } from '@/lib/storage';
import { HealthOfflineError } from './api-repository';
import { healthRepositoryFor } from './repository';
import { emptyDay, type HealthDay, type HealthPatch } from './types';

type Result = { ok: true } | { ok: false; error: string };
const FAILED = 'Não foi possível salvar agora. Tente novamente.';
const HISTORY_DAYS = 30;

function shiftDate(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return todayKey(new Date(y, m - 1, d + days));
}

type HealthValue = {
  today: HealthDay;
  loading: boolean;
  offline: boolean;
  reload: () => void;
  // Últimos n dias, do mais antigo para o mais novo (dias sem registro vêm como undefined).
  recent: (n: number) => { date: string; day: HealthDay | undefined }[];
  // Último valor informado (hoje ou antes) de uma medida.
  latest: <K extends 'systolic' | 'pulse' | 'weightKg'>(field: K) => { value: number; date: string; day: HealthDay } | null;
  save: (patch: HealthPatch) => Promise<Result>;
  addCup: (delta: 1 | -1) => Promise<Result>;
};

const HealthContext = createContext<HealthValue | null>(null);

export function HealthProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const source = user?.source ?? 'local';
  const repo = useMemo(() => healthRepositoryFor(source), [source]);

  const [data, setData] = useState<{ userId: string | null; days: HealthDay[]; offline: boolean }>({
    userId: null,
    days: [],
    offline: false,
  });
  const [reloadKey, setReloadKey] = useState(0);

  const days = useMemo(() => (data.userId === userId ? data.days : []), [data, userId]);
  const loading = userId !== null && data.userId !== userId;
  const offline = data.userId === userId && data.offline;
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const to = todayKey();
    const from = shiftDate(to, -(HISTORY_DAYS - 1));

    repo
      .range(userId, from, to)
      .then((items) => active && setData({ userId, days: items, offline: false }))
      .catch((error) => {
        if (!active) return;
        const cached = error instanceof HealthOfflineError ? error.cached : [];
        setData({ userId, days: cached, offline: error instanceof HealthOfflineError });
      });

    return () => {
      active = false;
    };
  }, [userId, repo, reloadKey]);

  // Contas do servidor: guarda uma cópia para mostrar quando ficar sem conexão.
  useEffect(() => {
    if (userId && source === 'server' && data.userId === userId && !data.offline) {
      setJSON(KEYS.healthCache(userId), data.days).catch(() => {});
    }
  }, [userId, source, data]);

  const byDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const dateToday = todayKey();
  const today = byDate.get(dateToday) ?? emptyDay(dateToday);

  const save = useCallback<HealthValue['save']>(
    async (patch) => {
      if (!userId) return { ok: false, error: FAILED };
      try {
        const saved = await repo.save(userId, todayKey(), patch);
        setData((cur) => ({
          ...cur,
          days: [saved, ...cur.days.filter((d) => d.date !== saved.date)].sort((a, b) => b.date.localeCompare(a.date)),
        }));
        return { ok: true };
      } catch (error) {
        return { ok: false, error: error instanceof Error && error.message ? error.message : FAILED };
      }
    },
    [userId, repo],
  );

  const addCup = useCallback<HealthValue['addCup']>(
    (delta) => save({ waterCups: Math.max(0, Math.min(30, (today.waterCups ?? 0) + delta)) }),
    [save, today.waterCups],
  );

  const recent = useCallback<HealthValue['recent']>(
    (n) => {
      const end = todayKey();
      return Array.from({ length: n }, (_, i) => {
        const date = shiftDate(end, -(n - 1 - i));
        return { date, day: byDate.get(date) };
      });
    },
    [byDate],
  );

  const latest = useCallback<HealthValue['latest']>(
    (field) => {
      const day = days.find((d) => d[field] != null); // days já vem do mais novo para o mais antigo
      return day ? { value: day[field] as number, date: day.date, day } : null;
    },
    [days],
  );

  const value = useMemo(
    () => ({ today, loading, offline, reload, recent, latest, save, addCup }),
    [today, loading, offline, reload, recent, latest, save, addCup],
  );

  return <HealthContext.Provider value={value}>{children}</HealthContext.Provider>;
}

export function useHealth(): HealthValue {
  const value = useContext(HealthContext);
  if (!value) throw new Error('useHealth precisa estar dentro de HealthProvider.');
  return value;
}
