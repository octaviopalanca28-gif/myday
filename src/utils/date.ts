import type { Activity, Habit } from '../types';

export function toDateStr(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function toTimeStr(d: Date = new Date()): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function parseDateStr(str: string): Date {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(str: string, days: number): string {
  const d = parseDateStr(str);
  d.setDate(d.getDate() + days);
  return toDateStr(d);
}

export function formatLongDatePt(str: string): string {
  const d = parseDateStr(str);
  const formatted = new Intl.DateTimeFormat('pt-PT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatShortDatePt(str: string): string {
  const d = parseDateStr(str);
  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: 'short',
  }).format(d);
}

export function getGreetingPt(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Bom dia';
  if (hour >= 12 && hour < 19) return 'Boa tarde';
  return 'Boa noite';
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = (hhmm || '00:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(totalMinutes: number): string {
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function activityOccursOnDate(act: Activity, targetDate: string): boolean {
  if (act.date === targetDate) return true;
  if (targetDate < act.date) return false;
  if (act.repeat === 'nenhuma') return false;
  const d = parseDateStr(targetDate);
  const start = parseDateStr(act.date);
  if (act.repeat === 'diaria') return true;
  if (act.repeat === 'dias_uteis') {
    const day = d.getDay();
    return day >= 1 && day <= 5;
  }
  if (act.repeat === 'semanal') return d.getDay() === start.getDay();
  if (act.repeat === 'mensal') return d.getDate() === start.getDate();
  return false;
}

export function getWeekDates(anchorDate: string): string[] {
  const d = parseDateStr(anchorDate);
  const day = d.getDay(); // 0=Sun
  const diffToMon = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMon);
  return Array.from({ length: 7 }, (_, i) => {
    const cur = new Date(d);
    cur.setDate(d.getDate() + i);
    return toDateStr(cur);
  });
}

export function getMonthGrid(year: number, monthIndex: number): Array<{ date: string; inMonth: boolean }> {
  const first = new Date(year, monthIndex, 1);
  const startDay = first.getDay();
  const offset = startDay === 0 ? -6 : 1 - startDay;
  const cursor = new Date(year, monthIndex, 1 + offset);
  const cells: Array<{ date: string; inMonth: boolean }> = [];
  for (let i = 0; i < 42; i++) {
    cells.push({ date: toDateStr(cursor), inMonth: cursor.getMonth() === monthIndex });
    cursor.setDate(cursor.getDate() + 1);
  }
  return cells;
}

export function computeHabitStreak(habit: Habit, todayStr: string = toDateStr()): number {
  const set = new Set(habit.completedDates);
  let streak = 0;
  let cursor = set.has(todayStr) ? todayStr : addDays(todayStr, -1);
  for (let i = 0; i < 365; i++) {
    if (set.has(cursor)) {
      streak++;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function genId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
