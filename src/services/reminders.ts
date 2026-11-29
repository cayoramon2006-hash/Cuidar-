// Lembretes diários de remédios usando notificações LOCAIS do aparelho
// (expo-notifications). Não precisa de internet, servidor nem chave de API.
import { isRunningInExpoGo } from 'expo';
import type * as NotificationsModule from 'expo-notifications';
import { Platform } from 'react-native';

export type ReminderMedicine = {
  id: string;
  name: string;
  dose: string;
  time: string; // "HH:MM"
};

const CHANNEL_ID = 'remedios';
const ID_PREFIX = 'remedio-';

export type ReminderUnavailableReason = 'web' | 'expo-go' | null;

// Onde os lembretes NÃO funcionam:
// - navegador (web): o Expo não agenda notificações locais;
// - Expo Go no Android: desde o SDK 53, apenas importar o expo-notifications lá
//   gera erro. Por isso o módulo só é carregado (lazy) quando é seguro.
export const reminderUnavailableReason: ReminderUnavailableReason =
  Platform.OS === 'web' ? 'web' : Platform.OS === 'android' && isRunningInExpoGo() ? 'expo-go' : null;

export const remindersSupported = reminderUnavailableReason === null;

let notificationsModule: typeof NotificationsModule | null = null;

function getNotifications(): typeof NotificationsModule {
  if (!notificationsModule) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    notificationsModule = require('expo-notifications') as typeof NotificationsModule;
  }
  return notificationsModule;
}

if (remindersSupported) {
  // Mostra o aviso mesmo com o app aberto.
  getNotifications().setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;

  const Notifications = getNotifications();
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Lembretes de remédios',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 400, 250, 400],
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
}

export async function ensureReminderPermission(): Promise<boolean> {
  if (!remindersSupported) return false;

  await ensureAndroidChannel();

  const Notifications = getNotifications();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;

  // Se o usuário já negou e o sistema não permite perguntar de novo,
  // o pedido retorna "não concedido" e o app orienta a abrir as configurações.
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export function parseTime(time: string): { hour: number; minute: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;

  return { hour, minute };
}

async function listOwnScheduled() {
  const all = await getNotifications().getAllScheduledNotificationsAsync();
  return all.filter((item) => item.identifier.startsWith(ID_PREFIX));
}

export async function cancelMedicineReminders() {
  if (!remindersSupported) return;

  const Notifications = getNotifications();
  const own = await listOwnScheduled();
  await Promise.all(
    own.map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier)),
  );
}

export async function areRemindersScheduled(): Promise<boolean> {
  if (!remindersSupported) return false;

  const own = await listOwnScheduled();
  return own.length > 0;
}

// Substitui todos os lembretes por um por remédio, repetindo todo dia no horário.
// Retorna quantos lembretes foram agendados.
export async function scheduleMedicineReminders(medicines: ReminderMedicine[]): Promise<number> {
  if (!remindersSupported) return 0;

  await ensureAndroidChannel();
  await cancelMedicineReminders();

  const Notifications = getNotifications();
  let scheduled = 0;

  for (const medicine of medicines) {
    const time = parseTime(medicine.time);
    if (!time) continue;

    await Notifications.scheduleNotificationAsync({
      identifier: `${ID_PREFIX}${medicine.id}`,
      content: {
        title: 'Hora do remédio 💊',
        body: `${medicine.name} — ${medicine.dose}`,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: time.hour,
        minute: time.minute,
        channelId: CHANNEL_ID,
      },
    });

    scheduled += 1;
  }

  return scheduled;
}

// Aviso de teste (chega em ~5 segundos) para o usuário conferir se funciona.
export async function sendTestReminder() {
  if (!remindersSupported) return;

  await ensureAndroidChannel();

  const Notifications = getNotifications();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Teste do Cuidar+ 💊',
      body: 'Está funcionando! Você receberá avisos nos horários dos remédios.',
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      channelId: CHANNEL_ID,
    },
  });
}
