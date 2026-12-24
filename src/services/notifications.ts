// Zitouna's local notifications (task 4.4, D11). Local only: nothing leaves the phone. The plan is rebuilt
// every time the app opens or goes to the background (so today's swipes cancel today's nudge), and
// covers the next 7 days in case the app isn't opened. Rules live in src/utils/notifyPlan.ts.
import { requireOptionalNativeModule } from 'expo';
import { router, type Href } from 'expo-router';
import i18n from 'i18next';
import { Alert, Platform } from 'react-native';

import { logOpened, logSent, recentLog } from '@/db/queries/notifications';
import { getSetting, setSetting } from '@/db/queries/settings';
import ar from '@/i18n/notifications.ar.json';
import en from '@/i18n/notifications.en.json';
import fr from '@/i18n/notifications.fr.json';
import { formatBytes } from '@/utils/format';
import { WILT_AFTER } from '@/utils/garden';
import type { SmartType } from '@/utils/smartNotify';
import {
  DEFAULT_TIME,
  ignoredInARow,
  pickMessage,
  planNotifications,
  pushRecent,
  TONES,
  type NotifyType,
  type Pools,
  type Tone,
} from '@/utils/notifyPlan';

import { syncBackgroundTask } from '../tasks/background';
import { loadGarden } from './garden';
import { pendingSmart, smartShown, type SmartPick } from './smartNotify';

type N = typeof import('expo-notifications');

// Native library: phones on an older build don't have it, so notifications simply stay off there.
const Notif: N | null =
  requireOptionalNativeModule('ExpoNotificationScheduler') !== null ? (require('expo-notifications') as N) : null;

// High importance so it pops up on screen (owner, 2026-12-24). Android never lets an app raise a channel's
// importance after creating it, so this is a new channel id and the old default one is deleted.
const CHANNEL = 'zitouna-high';
const OLD_CHANNELS = ['zitouna'];
type LangPools = Pools & { title: string; smart: Record<SmartType, string[]> };
const POOLS: Record<string, LangPools> = { en, fr, ar };

// Task 6.8: where a smart message opens.
const SMART_URL: Record<SmartType, Href> = {
  grown: '/garden',
  storage: '/map',
  junk: { pathname: '/swipe/[deckId]', params: { deckId: 'screenshots' } },
  bigFile: { pathname: '/swipe/[deckId]', params: { deckId: 'big-videos' } },
  weekly: '/stats',
};

const K = {
  enabled: 'notify.enabled',
  time: 'notify.time',
  tone: 'notify.tone',
  asked: 'notify.asked',
  scheduled: 'notify.scheduled',
  recent: 'notify.recent',
};

export const notificationsAvailable = () => Notif !== null;

export const isNotifyOn = () => getSetting(K.enabled) === '1';
export const getNotifyTime = () => getSetting(K.time) ?? DEFAULT_TIME;
export const getTone = (): Tone => {
  const t = getSetting(K.tone) as Tone | null;
  return t && TONES.includes(t) ? t : 'gentle';
};
export function setNotifyTime(time: string) {
  setSetting(K.time, time);
  void rescheduleNotifications();
}
export function setTone(tone: Tone) {
  setSetting(K.tone, tone);
  void rescheduleNotifications();
}

/** Turns notifications on (asks Android/iOS permission) or off. Returns the new state. */
export async function setNotifyOn(on: boolean): Promise<boolean> {
  if (!Notif) return false;
  if (on) {
    await ensureChannel(); // Android 13+ only shows the permission prompt once a channel exists
    const current = await Notif.getPermissionsAsync();
    const granted = current.granted || (await Notif.requestPermissionsAsync()).granted;
    if (!granted) {
      setSetting(K.enabled, '0');
      return false;
    }
  }
  setSetting(K.enabled, on ? '1' : '0');
  await syncBackgroundTask(on).catch(() => undefined); // task 6.8
  await rescheduleNotifications();
  return on;
}

type Scheduled = { id: string; type: NotifyType; at: number; key: string };

const readJson = <T>(key: string, fallback: T): T => {
  try {
    return JSON.parse(getSetting(key) ?? '') as T;
  } catch {
    return fallback;
  }
};

async function ensureChannel() {
  if (!Notif || Platform.OS !== 'android') return;
  for (const old of OLD_CHANNELS) await Notif.deleteNotificationChannelAsync(old);
  await Notif.setNotificationChannelAsync(CHANNEL, {
    name: i18n.t('notify.channel'),
    importance: Notif.AndroidImportance.HIGH,
  });
}

const urlFor = (type: NotifyType): Href => (type === 'nudge' ? '/swipe/all' : '/garden');

/** Notifications whose time has passed were shown: log them and remember their messages. */
function logShown(now: number) {
  const scheduled = readJson<Scheduled[]>(K.scheduled, []);
  const shown = scheduled.filter((s) => s.at <= now);
  for (const s of shown) {
    logSent(s.type, new Date(s.at));
    if (s.key.startsWith('smart.')) smartShown(s.key.split('.')[1] as SmartType);
  }
  if (shown.length)
    setSetting(
      K.recent,
      JSON.stringify(
        pushRecent(
          readJson<string[]>(K.recent, []),
          shown.map((s) => s.key),
        ),
      ),
    );
  setSetting(K.scheduled, JSON.stringify(scheduled.filter((s) => s.at > now)));
}

let running: Promise<void> | null = null;

/** Rebuilds the whole plan. Safe to call often; calls overlap into one. */
export function rescheduleNotifications(): Promise<void> {
  running ??= reschedule().finally(() => (running = null));
  return running;
}

async function reschedule() {
  if (!Notif) return;
  const now = Date.now();
  logShown(now);
  // Cancel only our own plan (not e.g. the dev test notification).
  for (const s of readJson<Scheduled[]>(K.scheduled, [])) await Notif.cancelScheduledNotificationAsync(s.id);
  setSetting(K.scheduled, '[]');
  if (!isNotifyOn() || !(await Notif.getPermissionsAsync()).granted) return;

  await ensureChannel();

  const garden = loadGarden();
  const log = recentLog(10);
  const plan = planNotifications({
    now: new Date(now),
    time: getNotifyTime(),
    tone: getTone(),
    todayMet: garden.todayMet,
    streak: garden.streak,
    missedRun: garden.missedRun,
    ignoredRun: ignoredInARow(log),
    lastSentAt: log[0]?.sentAt ?? null,
    wiltAfter: WILT_AFTER,
  });

  const pools = POOLS[i18n.language] ?? POOLS.en;
  let recent = readJson<string[]>(K.recent, []);
  const scheduled: Scheduled[] = [];
  // Task 6.8: a smart message takes the first plain nudge slot (still one notification that day).
  let smart = pendingSmart();
  for (const p of plan) {
    if (smart && p.type === 'nudge') {
      const body = smartBody(pools, smart);
      if (body) {
        const id = await Notif.scheduleNotificationAsync({
          content: { title: pools.title, body, data: { url: SMART_URL[smart.type], type: p.type, at: +p.at } },
          trigger: { type: Notif.SchedulableTriggerInputTypes.DATE, date: p.at, channelId: CHANNEL },
        });
        scheduled.push({ id, type: p.type, at: +p.at, key: `smart.${smart.type}` });
        smart = null;
        continue;
      }
    }
    const msg = pickMessage(pools, p.type, getTone(), recent);
    if (!msg) continue;
    recent = pushRecent(recent, [msg.key]); // also keeps the next days from repeating each other
    const id = await Notif.scheduleNotificationAsync({
      content: {
        title: pools.title,
        body: msg.text.replace('{{days}}', String(garden.streak)),
        data: { url: urlFor(p.type), type: p.type, at: +p.at },
      },
      trigger: { type: Notif.SchedulableTriggerInputTypes.DATE, date: p.at, channelId: CHANNEL },
    });
    scheduled.push({ id, type: p.type, at: +p.at, key: msg.key });
  }
  setSetting(K.scheduled, JSON.stringify(scheduled));
}

/**
 * After the first successful clean: a friendly pre-prompt, then the system permission. Asked once.
 */
export function askAfterFirstClean() {
  if (!Notif || getSetting(K.asked) === '1' || isNotifyOn()) return;
  setSetting(K.asked, '1');
  Alert.alert(i18n.t('notify.askTitle'), i18n.t('notify.askBody'), [
    { text: i18n.t('notify.askNo'), style: 'cancel' },
    { text: i18n.t('notify.askYes'), onPress: () => void setNotifyOn(true) },
  ]);
}

/** Root layout: show banners while the app is open, open the right screen on tap. Returns cleanup. */
export function listenToNotifications(): () => void {
  if (!Notif) return () => {};
  Notif.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  const handled = new Set<string>();
  const open = (response: import('expo-notifications').NotificationResponse | null) => {
    if (!response) return;
    const id = response.notification.request.identifier;
    if (handled.has(id)) return;
    handled.add(id);
    const data = response.notification.request.content.data as { url?: Href; type?: string; at?: number };
    if (data?.type && data.at) {
      // Still in the plan (app opened by the tap): log it opened now so the next rebuild doesn't log it
      // again as ignored.
      const scheduled = readJson<Scheduled[]>(K.scheduled, []);
      const mine = scheduled.find((s) => s.at === data.at && s.type === data.type);
      if (mine) {
        setSetting(K.scheduled, JSON.stringify(scheduled.filter((s) => s !== mine)));
        setSetting(K.recent, JSON.stringify(pushRecent(readJson<string[]>(K.recent, []), [mine.key])));
      }
      logOpened(data.type, new Date(data.at));
    }
    // Give the navigator a moment when the tap cold-started the app.
    if (data?.url) setTimeout(() => router.push(data.url as Href), 400);
    Notif.clearLastNotificationResponse(); // or the next cold start would open it again
  };
  open(Notif.getLastNotificationResponse());
  const sub = Notif.addNotificationResponseReceivedListener(open);
  return () => sub.remove();
}

/** Dev switch: a test nudge in 10 seconds (ignores quiet hours and limits). */
export async function devTestNotification(): Promise<boolean> {
  if (!Notif || !(await setNotifyOn(true))) return false;
  const pools = POOLS[i18n.language] ?? POOLS.en;
  const msg = pickMessage(pools, 'nudge', getTone(), []);
  await Notif.scheduleNotificationAsync({
    content: { title: pools.title, body: msg?.text ?? '', data: { url: urlFor('nudge') } },
    trigger: { type: Notif.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 10, channelId: CHANNEL },
  });
  return true;
}

function smartBody(pools: LangPools, smart: SmartPick): string | null {
  const text = pools.smart[smart.type]?.[0];
  if (!text) return null;
  return text.replace('{{n}}', String(smart.n ?? '')).replace('{{size}}', smart.size ? formatBytes(smart.size) : '');
}

/** Dev: shows a smart message in 10 s (task 6.8 test). */
export async function devShowSmart(smart: SmartPick) {
  if (!Notif) return;
  await ensureChannel();
  const pools = POOLS[i18n.language] ?? POOLS.en;
  await Notif.scheduleNotificationAsync({
    content: { title: pools.title, body: smartBody(pools, smart) ?? '', data: { url: SMART_URL[smart.type] } },
    trigger: { type: Notif.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 10, channelId: CHANNEL },
  });
}
