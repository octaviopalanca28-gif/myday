import { useEffect, useRef, useState, useCallback } from 'react';
import type { Activity } from '../types';
import { activityOccursOnDate, minutesToTime, timeToMinutes, toDateStr } from '../utils/date';
import {
  getToneLabel,
  playAlarmChime,
  startAlarmPlayback,
  stopCurrentAlarmPlayback,
} from '../utils/alarmAudio';

export { playAlarmChime };

export interface ActiveAlarm {
  key: string;
  activity: Activity;
  message: string;
  triggeredAt: string;
  toneId: string;
  toneLabel: string;
  isTest?: boolean;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  return await Notification.requestPermission();
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function sendBrowserNotification(title: string, body: string, tag?: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: tag || `myday-${Date.now()}`,
          requireInteraction: true,
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      tag: tag || `myday-${Date.now()}`,
    });
    return true;
  } catch {
    return false;
  }
}

export function useAlarmEngine(
  activities: Activity[],
  defaultSound: boolean,
  defaultTone = 'amanhecer'
) {
  const firedRef = useRef<Set<string>>(new Set());
  const snoozedRef = useRef<Map<string, number>>(new Map());
  const [activeAlarm, setActiveAlarm] = useState<ActiveAlarm | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const fireAlarm = useCallback(
    (act: Activity, message: string, key: string, triggeredAt: string, isTest = false) => {
      const toneId = act.alarmTone || defaultTone || 'amanhecer';
      const toneLabel = getToneLabel(toneId, act.alarmCustomToneName);
      const shouldPlay = isTest ? act.alarmSound !== false : act.alarmSound && defaultSound;

      if (shouldPlay) {
        startAlarmPlayback(toneId, { loop: true, volume: 0.85 });
        setIsPlaying(true);
      } else {
        stopCurrentAlarmPlayback();
        setIsPlaying(false);
      }

      if (!isTest) {
        sendBrowserNotification(`MYDAY — ${act.title}`, message, key);
      }

      setActiveAlarm({
        key,
        activity: act,
        message,
        triggeredAt,
        toneId,
        toneLabel,
        isTest,
      });
    },
    [defaultSound, defaultTone]
  );

  const checkAlarms = useCallback(() => {
    const now = new Date();
    const today = toDateStr(now);
    const currentMin = now.getHours() * 60 + now.getMinutes();

    // Check snoozed alarms first
    for (const [actId, wakeMs] of snoozedRef.current.entries()) {
      if (Date.now() >= wakeMs) {
        const act = activities.find((a) => a.id === actId && !a.completed);
        snoozedRef.current.delete(actId);
        if (act) {
          const msg = act.alarmMessage?.trim() || `Lembrete adiado: ${act.title} (${act.startTime})`;
          fireAlarm(act, msg, `${act.id}-snooze-${Date.now()}`, minutesToTime(currentMin));
          return;
        }
      }
    }

    for (const act of activities) {
      if (!act.alarmEnabled || act.completed) continue;
      if (!activityOccursOnDate(act, today)) continue;

      const baseTime = act.alarmTime || act.startTime;
      const targetMin = timeToMinutes(baseTime) - (act.leadMinutes || 0);
      const normalizedTarget = ((targetMin % 1440) + 1440) % 1440;
      const fireKey = `${today}:${act.id}:${normalizedTarget}`;

      if (firedRef.current.has(fireKey)) continue;

      // Trigger within a 1-minute window around target minute
      if (currentMin === normalizedTarget || (currentMin === normalizedTarget + 1 && now.getSeconds() < 30)) {
        firedRef.current.add(fireKey);
        const leadText =
          act.leadMinutes > 0
            ? `Começa em ${act.leadMinutes} min (${act.startTime}).`
            : `Agendado para ${act.startTime}.`;
        const msg = act.alarmMessage?.trim() ? `${act.alarmMessage.trim()} — ${leadText}` : leadText;
        fireAlarm(act, msg, fireKey, minutesToTime(currentMin));
        break;
      }
    }
  }, [activities, fireAlarm]);

  useEffect(() => {
    checkAlarms();
    const timer = window.setInterval(checkAlarms, 15000);
    return () => window.clearInterval(timer);
  }, [checkAlarms]);

  const stopAlarmSound = useCallback(() => {
    stopCurrentAlarmPlayback();
    setIsPlaying(false);
  }, []);

  const dismissAlarm = useCallback(() => {
    stopCurrentAlarmPlayback();
    setIsPlaying(false);
    setActiveAlarm(null);
  }, []);

  const snoozeAlarm = useCallback(
    (minutes: number) => {
      if (!activeAlarm) return;
      stopCurrentAlarmPlayback();
      setIsPlaying(false);
      snoozedRef.current.set(activeAlarm.activity.id, Date.now() + minutes * 60 * 1000);
      setActiveAlarm(null);
    },
    [activeAlarm]
  );

  const triggerTestAlarm = useCallback(
    (activity: Activity) => {
      const now = new Date();
      const timeLabel = minutesToTime(now.getHours() * 60 + now.getMinutes());
      const msg =
        activity.alarmMessage?.trim() ||
        `Pré-visualização do teu alarme para "${activity.title}" às ${activity.startTime}.`;
      fireAlarm(activity, msg, `test-${Date.now()}`, timeLabel, true);
    },
    [fireAlarm]
  );

  return { activeAlarm, isPlaying, stopAlarmSound, dismissAlarm, snoozeAlarm, triggerTestAlarm };
}
