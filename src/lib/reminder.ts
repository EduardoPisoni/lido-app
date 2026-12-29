/**
 * Lembrete diário de leitura: uma notificação local, agendada no próprio
 * celular. Nada passa por servidor.
 */
import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { router } from 'expo-router';
import Storage from 'expo-sqlite/kv-store';
import { useEffect } from 'react';
import { Platform } from 'react-native';

const REMINDER_ID = 'lembrete-diario';
const CHANNEL_ID = 'lembrete';
const REGISTER_URL = '/registrar';
/** Guarda o horário ("20:30") enquanto o lembrete está ativo. */
const TIME_KEY = 'lido.reminderTime';

// Mostra o lembrete mesmo se o app estiver aberto na hora.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Horário do lembrete, ou null se estiver desativado. */
export function getReminderTime(): string | null {
  return Storage.getItemSync(TIME_KEY);
}

const isAllowed = (p: Notifications.NotificationPermissionsStatus) =>
  p.granted || p.ios?.status === IosAuthorizationStatus.PROVISIONAL;

/** Se o celular deixa o app mostrar notificações. A pessoa pode bloquear a qualquer momento. */
export async function canNotify(): Promise<boolean> {
  return isAllowed(await Notifications.getPermissionsAsync());
}

async function createChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Lembrete de leitura',
    importance: AndroidImportance.DEFAULT,
  });
}

/** Agenda para todos os dias no horário (HH:MM). Com o mesmo id, substitui o anterior. */
async function schedule(time: string) {
  const [hour, minute] = time.split(':').map(Number);
  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_ID,
    content: {
      title: 'Hora de ler',
      body: 'Já leu hoje? Toque para registrar sua leitura.',
      data: { url: REGISTER_URL },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: CHANNEL_ID,
    },
  });
}

/**
 * Liga o lembrete no horário (HH:MM), no lugar do anterior. Devolve false se a
 * pessoa não permitir notificações.
 */
export async function enableReminder(time: string): Promise<boolean> {
  // O Android só pergunta sobre a permissão depois que existe um canal.
  await createChannel();
  if (!(await canNotify()) && !isAllowed(await Notifications.requestPermissionsAsync())) {
    return false;
  }

  await schedule(time);
  Storage.setItemSync(TIME_KEY, time);
  return true;
}

export async function disableReminder() {
  await Notifications.cancelScheduledNotificationAsync(REMINDER_ID);
  Storage.removeItemSync(TIME_KEY);
}

/**
 * Agenda de novo o lembrete ativo. O Android apaga os alarmes quando força a
 * parada do app, e a lista de agendados do expo-notifications não mostra isso:
 * por isso agenda sempre, sem conferir antes.
 */
async function refreshReminder() {
  if (!getReminderTime()) return;
  await createChannel();
  // Lê de novo: a pessoa pode ter mudado ou desligado o lembrete enquanto isso.
  const time = getReminderTime();
  if (time) await schedule(time);
}

/** Refaz o agendamento do lembrete a cada abertura do app. */
export function useReminderRefresh() {
  useEffect(() => {
    // Se falhar, a próxima abertura tenta de novo.
    refreshReminder().catch(() => {});
  }, []);
}

/** Abre "Registrar leitura" quando a pessoa toca no lembrete, com o app aberto ou fechado. */
export function useReminderTap() {
  useEffect(() => {
    const open = (response: Notifications.NotificationResponse) => {
      if (response.notification.request.content.data?.url !== REGISTER_URL) return;
      router.navigate(REGISTER_URL);
      // Sem limpar, o mesmo toque seria tratado de novo na próxima abertura.
      Notifications.clearLastNotificationResponse();
    };
    const last = Notifications.getLastNotificationResponse();
    if (last) open(last);
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, []);
}
