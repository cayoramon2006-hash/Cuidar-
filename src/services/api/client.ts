// Cliente HTTP do back-end do Cuidar+.
// - Guarda o access token em memória e renova sozinho com o refresh token (uma vez por vez).
// - Falha de rede vira ApiError com status 0 ("sem conexão"), para o app poder agir offline.
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get isNetwork() {
    return this.status === 0;
  }
}

const TIMEOUT_MS = 12_000;
const NETWORK_MESSAGE = 'Sem conexão com o servidor.';

let baseUrl = '';
const tokens: { access: string | null; refresh: string | null } = { access: null, refresh: null };
let hooks: { onRefreshed?: (refreshToken: string) => void; onExpired?: () => void } = {};

// "192.168.0.10:3333" -> "http://192.168.0.10:3333"; devolve null se for inválido.
export function normalizeBaseUrl(input: string): string | null {
  let value = input.trim();
  if (!value) return null;
  if (!/^https?:\/\//i.test(value)) value = `http://${value}`;
  value = value.replace(/\/+$/, '');
  return /^https?:\/\/[^\s/:]+(:\d{1,5})?(\/[^\s]*)?$/i.test(value) ? value : null;
}

export function setBaseUrl(url: string) {
  baseUrl = url;
}

export function setSessionTokens(next: { access?: string | null; refresh: string | null }) {
  tokens.access = next.access ?? null;
  tokens.refresh = next.refresh;
}

export function clearSessionTokens() {
  tokens.access = null;
  tokens.refresh = null;
}

export function setSessionHooks(next: typeof hooks) {
  hooks = next;
}

async function rawFetch(path: string, method: string, json: unknown, accessToken: string | null): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response;

  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: json !== undefined ? JSON.stringify(json) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, NETWORK_MESSAGE);
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 204) return null;

  const data = (await response.json().catch(() => null)) as { error?: string } | null;
  if (!response.ok) throw new ApiError(response.status, data?.error ?? 'Erro ao falar com o servidor.');
  return data;
}

type TokenResponse = { accessToken: string; refreshToken: string };
let refreshing: Promise<void> | null = null;

async function refreshTokens(): Promise<void> {
  if (!tokens.refresh) throw new ApiError(401, 'Sessão expirada. Entre novamente.');

  refreshing ??= (async () => {
    try {
      const data = (await rawFetch('/api/v1/auth/refresh', 'POST', { refreshToken: tokens.refresh }, null)) as TokenResponse;
      tokens.access = data.accessToken;
      tokens.refresh = data.refreshToken; // o refresh token antigo deixou de valer (rotação)
      hooks.onRefreshed?.(data.refreshToken);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearSessionTokens();
        hooks.onExpired?.();
      }
      throw error;
    } finally {
      refreshing = null;
    }
  })();

  return refreshing;
}

export async function apiRequest<T>(path: string, options: { method?: string; json?: unknown; auth?: boolean } = {}): Promise<T> {
  const { method = 'GET', json, auth = true } = options;

  if (auth && !tokens.access) await refreshTokens();

  try {
    return (await rawFetch(path, method, json, auth ? tokens.access : null)) as T;
  } catch (error) {
    // access token expirado: renova e tenta de novo uma única vez
    if (auth && error instanceof ApiError && error.status === 401 && tokens.refresh) {
      await refreshTokens();
      return (await rawFetch(path, method, json, tokens.access)) as T;
    }
    throw error;
  }
}

// Confere se há um servidor Cuidar+ respondendo no endereço informado.
export async function checkServer(url: string): Promise<{ ok: boolean; message: string }> {
  const base = normalizeBaseUrl(url);
  if (!base) return { ok: false, message: 'Endereço inválido. Exemplo: http://192.168.0.10:3333' };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6_000);
  try {
    const response = await fetch(`${base}/health`, { signal: controller.signal });
    const data = (await response.json().catch(() => null)) as { service?: string } | null;
    return response.ok && data?.service === 'cuidarmais-backend'
      ? { ok: true, message: 'Conectado ao servidor Cuidar+.' }
      : { ok: false, message: 'Este endereço respondeu, mas não parece ser o servidor Cuidar+.' };
  } catch {
    return { ok: false, message: 'Não foi possível conectar. Confira o endereço e se o servidor está ligado.' };
  } finally {
    clearTimeout(timer);
  }
}
