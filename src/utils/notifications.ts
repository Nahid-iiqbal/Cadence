import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { ReminderKind, Task } from '../types';
import { formatHour, getTaskIso, parseIsoDate } from './date';

export type PermissionState = NotificationPermission | 'unsupported';
export type ExactAlarmPermissionState = 'granted' | 'denied' | 'unsupported';

export const CHANNEL_ID = 'cadence_reminders';
export const ACTION_PRE_TYPE = 'TASK_PRE_REMINDER';
export const ACTION_POST_TYPE = 'TASK_POST_REMINDER';

function hashToInt(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h % 2000000000) + 1;
}

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform();
}

export function getNotificationPermission(): PermissionState {
  if (isNativeAndroid()) {
    return 'default';
  }
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function checkNotificationPermission(): Promise<PermissionState> {
  if (isNativeAndroid()) {
    try {
      const status = await LocalNotifications.checkPermissions();
      if (status.display === 'granted') return 'granted';
      if (status.display === 'denied') return 'denied';
      return 'default';
    } catch (error) {
      console.error('Unable to check notification permission', error);
      return 'default';
    }
  }
  return getNotificationPermission();
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  if (isNativeAndroid()) {
    try {
      const status = await LocalNotifications.requestPermissions();
      if (status.display === 'granted') return 'granted';
      if (status.display === 'denied') return 'denied';
      return 'default';
    } catch {
      return 'denied';
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function checkExactAlarmPermission(): Promise<ExactAlarmPermissionState> {
  if (!isNativeAndroid()) return 'unsupported';
  try {
    const status = await LocalNotifications.checkExactNotificationSetting();
    return status.exact_alarm === 'granted' ? 'granted' : 'denied';
  } catch (error) {
    console.error('Unable to check exact alarm permission', error);
    return 'denied';
  }
}

export async function requestExactAlarmPermission(): Promise<ExactAlarmPermissionState> {
  if (!isNativeAndroid()) return 'unsupported';
  try {
    const status = await LocalNotifications.changeExactNotificationSetting();
    return status.exact_alarm === 'granted' ? 'granted' : 'denied';
  } catch (error) {
    console.error('Unable to request exact alarm permission', error);
    return 'denied';
  }
}

let nativeSetupDone = false;

export async function initNativeNotifications(
  onAction: (action: 'complete' | 'reschedule', taskId: string) => void
): Promise<() => void> {
  if (!isNativeAndroid()) return () => undefined;

  if (!nativeSetupDone) {
    nativeSetupDone = true;
    try {
      await LocalNotifications.createChannel({
        id: CHANNEL_ID,
        name: 'Task Reminders',
        description: 'Pre-task and post-task alerts with quick actions',
        importance: 4,
        visibility: 1,
        vibration: true,
        sound: 'default',
      });
    } catch {
      // channel may already exist
    }

    try {
      await LocalNotifications.registerActionTypes({
        types: [
          {
            id: ACTION_PRE_TYPE,
            actions: [
              { id: 'reschedule', title: 'Reschedule', foreground: true },
            ],
          },
          {
            id: ACTION_POST_TYPE,
            actions: [
              { id: 'complete', title: 'Complete', foreground: false },
              { id: 'reschedule', title: 'Reschedule', foreground: true },
            ],
          },
        ],
      });
    } catch {
      // ignore if unsupported
    }
  }

  const listener = await LocalNotifications.addListener(
    'localNotificationActionPerformed',
    (event) => {
      const taskId = event.notification.extra?.taskId as string | undefined;
      if (!taskId) return;
      if (event.actionId === 'complete') {
        onAction('complete', taskId);
      } else if (event.actionId === 'reschedule') {
        onAction('reschedule', taskId);
      }
    }
  );

  return () => {
    void listener.remove();
  };
}

export async function syncNativeTaskNotifications(
  tasks: Task[],
  enabled: boolean,
  leadMinutes: number,
  clock24: boolean
): Promise<void> {
  if (!isNativeAndroid()) return;

  const pending = await LocalNotifications.getPending();
  const toSchedule: Parameters<typeof LocalNotifications.schedule>[0]['notifications'] = [];

  const notificationAccess =
    enabled && (await LocalNotifications.checkPermissions()).display === 'granted';
  if (notificationAccess) {
    const exactAlarmGranted = (await checkExactAlarmPermission()) === 'granted';
    const nowMs = Date.now();

    for (const task of tasks) {
      if (task.done || task.hour === null) continue;

      const baseDate = parseIsoDate(getTaskIso(task));
      const startAt = new Date(
        baseDate.getFullYear(),
        baseDate.getMonth(),
        baseDate.getDate(),
        task.hour,
        0,
        0
      );
      const preAt = new Date(startAt.getTime() - leadMinutes * 60 * 1000);
      const postAt = new Date(startAt.getTime() + 60 * 60 * 1000);

      if (preAt.getTime() > nowMs + 2000) {
        toSchedule.push({
          id: hashToInt(`${task.id}:pre`),
          title: `Upcoming · ${task.title}`,
          body: `Starts in ${leadMinutes} min · ${formatHour(task.hour, clock24)}`,
          channelId: CHANNEL_ID,
          actionTypeId: ACTION_PRE_TYPE,
          isExactNotification: exactAlarmGranted,
          schedule: { at: preAt, allowWhileIdle: true },
          extra: { taskId: task.id, kind: 'pre' },
        });
      }

      if (postAt.getTime() > nowMs + 2000) {
        toSchedule.push({
          id: hashToInt(`${task.id}:post`),
          title: `Time's up · ${task.title}`,
          body: `Finished ${formatHour(task.hour + 1, clock24)}? Mark complete or reschedule.`,
          channelId: CHANNEL_ID,
          actionTypeId: ACTION_POST_TYPE,
          isExactNotification: exactAlarmGranted,
          schedule: { at: postAt, allowWhileIdle: true },
          extra: { taskId: task.id, kind: 'post' },
        });
      }
    }
  }

  if (toSchedule.length > 0) {
    await LocalNotifications.schedule({ notifications: toSchedule });
  }

  const scheduledIds = new Set(toSchedule.map((notification) => notification.id));
  const staleIds = pending.notifications
    .filter((notification) => !scheduledIds.has(notification.id))
    .map((notification) => ({ id: notification.id }));
  if (staleIds.length > 0) {
    await LocalNotifications.cancel({ notifications: staleIds });
  }
}

export async function sendPhoneNotification(options: {
  title: string;
  body: string;
  tag: string;
  kind: ReminderKind;
  taskId?: string;
  url?: string;
}): Promise<boolean> {
  if (isNativeAndroid()) {
    try {
      const perm = await checkNotificationPermission();
      if (perm !== 'granted') return false;
      await LocalNotifications.schedule({
        notifications: [
          {
            id: hashToInt(`${options.tag}:${Date.now()}`),
            title: options.title,
            body: options.body,
            channelId: CHANNEL_ID,
            actionTypeId: options.kind === 'post' ? ACTION_POST_TYPE : ACTION_PRE_TYPE,
            schedule: { at: new Date(Date.now() + 1000), allowWhileIdle: true },
            extra: { taskId: options.taskId, kind: options.kind },
          },
        ],
      });
      return true;
    } catch (error) {
      console.error('Unable to send native reminder notification', error);
      return false;
    }
  }

  if (getNotificationPermission() !== 'granted') return false;

  const actions =
    options.kind === 'post'
      ? [
          { action: 'complete', title: 'Complete' },
          { action: 'reschedule', title: 'Reschedule' },
        ]
      : [{ action: 'reschedule', title: 'Reschedule' }];

  const payload = {
    body: options.body,
    tag: options.tag,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    data: { url: options.url ?? '/#/', taskId: options.taskId, kind: options.kind },
    actions,
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(options.title, payload as NotificationOptions);
        return true;
      }
    }
    const n = new Notification(options.title, {
      body: payload.body,
      tag: payload.tag,
      icon: payload.icon,
      data: payload.data,
    });
    n.onclick = () => {
      window.focus();
      if (options.taskId) {
        window.location.hash = `/reschedule/${encodeURIComponent(options.taskId)}`;
      }
      n.close();
    };
    return true;
  } catch (error) {
    console.error('Unable to send reminder notification', error);
    return false;
  }
}
