// Escolha de ONDE a conta é criada/usada: neste aparelho (offline) ou num servidor Cuidar+.
// Isto só vale para a próxima entrada/cadastro; quem já está logado continua no modo da sua conta.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { getJSON, KEYS, setJSON } from '@/lib/storage';
import { checkServer } from '@/services/api/client';

export type Source = 'local' | 'server';
type Saved = { mode: Source; url: string };

type ConnectionValue = {
  mode: Source;
  url: string;
  setMode: (mode: Source) => void;
  setUrl: (url: string) => void;
  test: () => Promise<{ ok: boolean; message: string }>;
};

const DEFAULT_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3333';
const ConnectionContext = createContext<ConnectionValue | null>(null);

export function ConnectionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Saved>({ mode: 'local', url: DEFAULT_URL });

  useEffect(() => {
    getJSON<Saved>(KEYS.connection, { mode: 'local', url: DEFAULT_URL }).then(setState);
  }, []);

  const update = useCallback((changes: Partial<Saved>) => {
    setState((current) => {
      const next = { ...current, ...changes };
      setJSON(KEYS.connection, next).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo<ConnectionValue>(
    () => ({
      ...state,
      setMode: (mode) => update({ mode }),
      setUrl: (url) => update({ url }),
      test: () => checkServer(state.url),
    }),
    [state, update],
  );

  return <ConnectionContext.Provider value={value}>{children}</ConnectionContext.Provider>;
}

export function useConnection(): ConnectionValue {
  const value = useContext(ConnectionContext);
  if (!value) throw new Error('useConnection precisa estar dentro de ConnectionProvider.');
  return value;
}
