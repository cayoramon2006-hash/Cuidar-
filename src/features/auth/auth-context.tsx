// Dois tipos de conta:
//  • "local"  — só neste aparelho (offline). Senha com hash no cofre do sistema.
//  • "server" — conta no back-end (JWT + refresh token). O app guarda só o refresh token
//               no cofre e renova o access token sozinho; sem internet, continua com os dados salvos.
import * as Crypto from 'expo-crypto';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { KEYS, secure } from '@/lib/storage';
import { authApi, type AuthResponse } from '@/services/api/auth-api';
import {
  ApiError,
  clearSessionTokens,
  normalizeBaseUrl,
  setBaseUrl,
  setSessionHooks,
  setSessionTokens,
} from '@/services/api/client';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Source = 'local' | 'server';
export type User = { id: string; name: string; email: string; source: Source };
type Account = { id: string; name: string; email: string; salt: string; hash: string; createdAt: string };
export type AuthResult = { ok: true } | { ok: false; error: string };
export type Where = { source: 'local' } | { source: 'server'; url: string };

type ServerSession = { user: Omit<User, 'source'>; refreshToken: string; baseUrl: string };

type AuthValue = {
  user: User | null;
  loading: boolean;
  register: (input: { name: string; email: string; password: string }, where: Where) => Promise<AuthResult>;
  login: (email: string, password: string, where: Where) => Promise<AuthResult>;
  logout: () => Promise<void>;
  updateName: (name: string) => Promise<AuthResult>;
  deleteServerAccount: (password: string) => Promise<AuthResult>;
};

const AuthContext = createContext<AuthValue | null>(null);

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const GENERIC_ERROR = 'Algo deu errado. Tente novamente.';
const BAD_URL = 'Endereço do servidor inválido. Exemplo: http://192.168.0.10:3333';

// ── conta local ─────────────────────────────────────────────
async function readAccounts(): Promise<Account[]> {
  try {
    const raw = await secure.get(KEYS.accounts);
    return raw ? (JSON.parse(raw) as Account[]) : [];
  } catch {
    return [];
  }
}

const writeAccounts = (accounts: Account[]) => secure.set(KEYS.accounts, JSON.stringify(accounts));

async function newSalt() {
  const bytes = await Crypto.getRandomBytesAsync(16);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

// SHA-256 com sal. Suficiente para o modo local; no servidor a senha usa scrypt.
const hashPassword = (salt: string, password: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${password}`);

const localUser = (a: Account): User => ({ id: a.id, name: a.name, email: a.email, source: 'local' });

// ── ponteiro da sessão (qual conta está aberta) ────────────────
type Pointer = { source: Source; userId: string };

async function readPointer(): Promise<Pointer | null> {
  const raw = await AsyncStorage.getItem(KEYS.session);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Pointer;
    if (parsed && typeof parsed === 'object' && parsed.userId) return parsed;
  } catch {
    // formato antigo: apenas o id da conta local
  }
  return { source: 'local', userId: raw };
}

const writePointer = (pointer: Pointer) => AsyncStorage.setItem(KEYS.session, JSON.stringify(pointer));

async function readServerSession(): Promise<ServerSession | null> {
  try {
    const raw = await secure.get(KEYS.serverSession);
    return raw ? (JSON.parse(raw) as ServerSession) : null;
  } catch {
    return null;
  }
}

const writeServerSession = (session: ServerSession) => secure.set(KEYS.serverSession, JSON.stringify(session));

const messageOf = (error: unknown) => {
  if (error instanceof ApiError) return error.message;
  // Mostra o motivo real no terminal (Metro / adb logcat) para facilitar achar o problema no aparelho.
  console.warn('[auth] erro inesperado:', error);
  return GENERIC_ERROR;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const serverSession = useRef<ServerSession | null>(null);

  // Apaga tudo que é da sessão (memória + cofre) e fecha a conta.
  const clearSession = useCallback(async () => {
    clearSessionTokens();
    serverSession.current = null;
    await AsyncStorage.removeItem(KEYS.session);
    await secure.remove(KEYS.serverSession).catch(() => {});
    setUser(null);
  }, []);

  useEffect(() => {
    setSessionHooks({
      onRefreshed: (refreshToken) => {
        if (!serverSession.current) return;
        serverSession.current = { ...serverSession.current, refreshToken };
        writeServerSession(serverSession.current).catch(() => {});
      },
      onExpired: () => {
        clearSession();
      },
    });
  }, [clearSession]);

  useEffect(() => {
    (async () => {
      try {
        const pointer = await readPointer();
        if (!pointer) return;

        if (pointer.source === 'local') {
          const account = (await readAccounts()).find((a) => a.id === pointer.userId);
          if (account) setUser(localUser(account));
          return;
        }

        const saved = await readServerSession();
        if (!saved || saved.user.id !== pointer.userId) return;

        serverSession.current = saved;
        setBaseUrl(saved.baseUrl);
        setSessionTokens({ refresh: saved.refreshToken });
        setUser({ ...saved.user, source: 'server' });

        // Em segundo plano: confere a sessão e atualiza o nome. Sem internet, segue com o que está salvo.
        authApi
          .me()
          .then((me) => setUser((current) => (current ? { ...current, name: me.name, email: me.email } : current)))
          .catch(() => {});
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const openServerSession = useCallback(async (data: AuthResponse, baseUrl: string) => {
    setBaseUrl(baseUrl);
    setSessionTokens({ access: data.accessToken, refresh: data.refreshToken });
    const session: ServerSession = { user: data.user, refreshToken: data.refreshToken, baseUrl };
    serverSession.current = session;
    await writeServerSession(session);
    await writePointer({ source: 'server', userId: data.user.id });
    setUser({ ...data.user, source: 'server' });
  }, []);

  const register = useCallback<AuthValue['register']>(
    async ({ name, email, password }, where) => {
      try {
        if (where.source === 'server') {
          const base = normalizeBaseUrl(where.url);
          if (!base) return { ok: false, error: BAD_URL };
          setBaseUrl(base);
          await openServerSession(await authApi.register({ name: name.trim(), email: email.trim(), password }), base);
          return { ok: true };
        }

        const cleanEmail = email.trim().toLowerCase();
        const accounts = await readAccounts();
        if (accounts.some((a) => a.email === cleanEmail)) {
          return { ok: false, error: 'Já existe uma conta com este e-mail.' };
        }

        const salt = await newSalt();
        const account: Account = {
          id: `u_${Date.now().toString(36)}${salt.slice(0, 6)}`,
          name: name.trim(),
          email: cleanEmail,
          salt,
          hash: await hashPassword(salt, password),
          createdAt: new Date().toISOString(),
        };
        await writeAccounts([...accounts, account]);
        await writePointer({ source: 'local', userId: account.id });
        setUser(localUser(account));
        return { ok: true };
      } catch (error) {
        return { ok: false, error: messageOf(error) };
      }
    },
    [openServerSession],
  );

  const login = useCallback<AuthValue['login']>(
    async (email, password, where) => {
      try {
        if (where.source === 'server') {
          const base = normalizeBaseUrl(where.url);
          if (!base) return { ok: false, error: BAD_URL };
          setBaseUrl(base);
          await openServerSession(await authApi.login({ email: email.trim(), password }), base);
          return { ok: true };
        }

        const account = (await readAccounts()).find((a) => a.email === email.trim().toLowerCase());
        const invalid = { ok: false, error: 'E-mail ou senha incorretos.' } as const;
        if (!account) return invalid;
        if ((await hashPassword(account.salt, password)) !== account.hash) return invalid;

        await writePointer({ source: 'local', userId: account.id });
        setUser(localUser(account));
        return { ok: true };
      } catch (error) {
        return { ok: false, error: messageOf(error) };
      }
    },
    [openServerSession],
  );

  const logout = useCallback(async () => {
    const session = serverSession.current;
    if (session) await authApi.logout(session.refreshToken).catch(() => {});
    await clearSession();
  }, [clearSession]);

  const updateName = useCallback<AuthValue['updateName']>(
    async (name) => {
      const clean = name.trim();
      if (clean.length < 2) return { ok: false, error: 'Digite pelo menos 2 letras.' };
      if (!user) return { ok: false, error: GENERIC_ERROR };

      try {
        if (user.source === 'server') {
          const updated = await authApi.updateName(clean);
          if (serverSession.current) {
            serverSession.current = { ...serverSession.current, user: updated };
            await writeServerSession(serverSession.current);
          }
          setUser({ ...updated, source: 'server' });
          return { ok: true };
        }

        const accounts = await readAccounts();
        await writeAccounts(accounts.map((a) => (a.id === user.id ? { ...a, name: clean } : a)));
        setUser({ ...user, name: clean });
        return { ok: true };
      } catch (error) {
        return { ok: false, error: messageOf(error) };
      }
    },
    [user],
  );

  // LGPD: apaga a conta no servidor e tudo que está ligado a ela.
  const deleteServerAccount = useCallback<AuthValue['deleteServerAccount']>(
    async (password) => {
      if (user?.source !== 'server') return { ok: false, error: GENERIC_ERROR };
      if (!password) return { ok: false, error: 'Digite sua senha para confirmar.' };

      try {
        await authApi.deleteAccount(password);
        await AsyncStorage.removeItem(KEYS.medicinesCache(user.id));
        await clearSession();
        return { ok: true };
      } catch (error) {
        return { ok: false, error: messageOf(error) };
      }
    },
    [user, clearSession],
  );

  const value = useMemo(
    () => ({ user, loading, register, login, logout, updateName, deleteServerAccount }),
    [user, loading, register, login, logout, updateName, deleteServerAccount],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth precisa estar dentro de AuthProvider.');
  return value;
}
