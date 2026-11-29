import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export async function getJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function setJSON(key: string, value: unknown): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

// Armazenamento para dados sensíveis (contas). No celular usa o cofre do sistema
// (Keychain/Keystore). No navegador o SecureStore não existe, então usa o
// armazenamento comum — suficiente apenas para testes.
const LEGACY_KEYS: Record<string, string> = {
  'cuidarmais.accounts': '@cuidarmais/accounts',
  'cuidarmais.server-session': '@cuidarmais/server-session',
};

export const secure = {
  async get(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      // versões antigas gravavam com "@cuidarmais/..." no navegador: lê de lá se o novo ainda não existir
      return (await AsyncStorage.getItem(key)) ?? (await AsyncStorage.getItem(LEGACY_KEYS[key] ?? key));
    }
    return SecureStore.getItemAsync(key);
  },
  async set(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') return AsyncStorage.setItem(key, value);
    return SecureStore.setItemAsync(key, value);
  },
  async remove(key: string): Promise<void> {
    if (Platform.OS === 'web') return AsyncStorage.removeItem(key);
    return SecureStore.deleteItemAsync(key);
  },
};

export const KEYS = {
  prefs: '@cuidarmais/prefs',
  // Chaves do SecureStore só podem ter letras, números, ".", "-" e "_" (sem "@" nem "/").
  accounts: 'cuidarmais.accounts',
  session: '@cuidarmais/session',
  medicines: (userId: string) => `@cuidarmais/medicines/${userId}`,
  medicinesCache: (userId: string) => `@cuidarmais/medicines-cache/${userId}`,
  contacts: (userId: string) => `@cuidarmais/contacts/${userId}`,
  contactsCache: (userId: string) => `@cuidarmais/contacts-cache/${userId}`,
  health: (userId: string) => `@cuidarmais/health/${userId}`,
  healthCache: (userId: string) => `@cuidarmais/health-cache/${userId}`,
  connection: '@cuidarmais/connection',
  serverSession: 'cuidarmais.server-session',
};
