// Background task (task 6.8). Loaded from index.ts BEFORE expo-router, so Android can run it while the app
// is closed. It looks for something worth saying (counts only), then rebuilds the notification plan: it
// never shows a notification itself, the plan's one-a-day and quiet-hours rules decide when.
import { requireOptionalNativeModule } from 'expo';

export const BACKGROUND_TASK = 'zeroclutter-smart-check';

type TaskManager = typeof import('expo-task-manager');
type BackgroundTask = typeof import('expo-background-task');

const available =
  requireOptionalNativeModule('ExpoTaskManager') !== null && requireOptionalNativeModule('ExpoBackgroundTask') !== null;
const TM: TaskManager | null = available ? (require('expo-task-manager') as TaskManager) : null;
const BT: BackgroundTask | null = available ? (require('expo-background-task') as BackgroundTask) : null;

if (TM && BT) {
  TM.defineTask(BACKGROUND_TASK, async () => {
    try {
      // Loaded lazily: the database and translations are only needed when the task really runs.
      require('@/i18n');
      const { checkSmart } = require('@/services/smartNotify') as typeof import('@/services/smartNotify');
      const { rescheduleNotifications } =
        require('@/services/notifications') as typeof import('@/services/notifications');
      await checkSmart();
      await rescheduleNotifications();
      return BT.BackgroundTaskResult.Success;
    } catch {
      return BT.BackgroundTaskResult.Failed;
    }
  });
}

/** On while reminders are on (about every 6 hours, Android decides the exact time). */
export async function syncBackgroundTask(on: boolean) {
  if (!TM || !BT) return;
  const registered = await TM.isTaskRegisteredAsync(BACKGROUND_TASK);
  if (on && !registered) await BT.registerTaskAsync(BACKGROUND_TASK, { minimumInterval: 6 * 60 });
  if (!on && registered) await BT.unregisterTaskAsync(BACKGROUND_TASK);
}

export const isBackgroundTaskOn = async () => (TM ? TM.isTaskRegisteredAsync(BACKGROUND_TASK) : false);

/** Dev switch: runs the task now (Android test worker). */
export const runBackgroundTaskNow = () => BT?.triggerTaskWorkerForTestingAsync() ?? Promise.resolve(false);
