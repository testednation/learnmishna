import type { DailyGoalState } from '../types/mishnah';

export const DEFAULT_DAILY_GOAL: DailyGoalState = {
  targetPerDay: 2, // Traditional Mishnah Yomit pace
  history: {},
};

export const GOAL_PRESETS = [
  { value: 1, label: '1', note: 'Daily single' },
  { value: 2, label: '2', note: 'Mishnah Yomit' },
  { value: 4, label: '4', note: 'Half chapter' },
  { value: 6, label: '6', note: 'Full chapter' },
  { value: 10, label: '10', note: 'Intensive' },
];

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(date: Date, delta: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
  return next;
}

export function getTodayStudiedCount(goal: DailyGoalState, now: Date = new Date()): number {
  const key = getLocalDateKey(now);
  return goal.history[key]?.length ?? 0;
}

export function recordMishnahStudyForToday(
  goal: DailyGoalState,
  mishnahId: string,
  studied: boolean,
  now: Date = new Date()
): DailyGoalState {
  const key = getLocalDateKey(now);
  const current = goal.history[key] ?? [];
  let updated: string[];

  if (studied) {
    if (current.includes(mishnahId)) return goal;
    updated = [...current, mishnahId];
  } else {
    if (!current.includes(mishnahId)) return goal;
    updated = current.filter((id) => id !== mishnahId);
  }

  const nextHistory = { ...goal.history };
  if (updated.length > 0) {
    nextHistory[key] = updated;
  } else {
    delete nextHistory[key];
  }

  return {
    ...goal,
    history: nextHistory,
  };
}

export interface StreakMetrics {
  todayCount: number;
  target: number;
  todayMet: boolean;
  currentStreak: number;
  longestStreak: number;
  last7Days: Array<{
    dateKey: string;
    dayShort: string;
    count: number;
    met: boolean;
    isToday: boolean;
  }>;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function computeStreakMetrics(
  goal: DailyGoalState,
  now: Date = new Date()
): StreakMetrics {
  const target = Math.max(1, goal.targetPerDay || 2);
  const todayKey = getLocalDateKey(now);
  const todayCount = goal.history[todayKey]?.length ?? 0;
  const todayMet = todayCount >= target;

  // Current streak: count backwards from today if met, or from yesterday if today still in progress
  let currentStreak = 0;
  let cursor = todayMet ? now : addDays(now, -1);
  while (true) {
    const k = getLocalDateKey(cursor);
    const cnt = goal.history[k]?.length ?? 0;
    if (cnt >= target) {
      currentStreak++;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  // Longest streak across all recorded dates
  const metKeys = Object.entries(goal.history)
    .filter(([, ids]) => ids.length >= target)
    .map(([k]) => k)
    .sort();

  let longestStreak = 0;
  let run = 0;
  let prevTime: number | null = null;

  for (const k of metKeys) {
    const [yy, mm, dd] = k.split('-').map(Number);
    const dt = new Date(yy, (mm || 1) - 1, dd || 1);
    const time = dt.getTime();
    if (prevTime !== null && Math.round((time - prevTime) / 86400000) === 1) {
      run++;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prevTime = time;
  }

  if (currentStreak > longestStreak) longestStreak = currentStreak;

  // Last 7 days (oldest -> today)
  const last7Days: StreakMetrics['last7Days'] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const d = addDays(now, offset);
    const dateKey = getLocalDateKey(d);
    const count = goal.history[dateKey]?.length ?? 0;
    last7Days.push({
      dateKey,
      dayShort: DAY_NAMES[d.getDay()],
      count,
      met: count >= target,
      isToday: offset === 0,
    });
  }

  return {
    todayCount,
    target,
    todayMet,
    currentStreak,
    longestStreak,
    last7Days,
  };
}

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export interface StudyHistoryDayPoint {
  dateKey: string;
  shortLabel: string;
  fullLabel: string;
  weekday: string;
  count: number;
  target: number;
  met: boolean;
  cumulative: number;
  mishnahIds: string[];
  isToday: boolean;
}

export interface StudyHistorySummary {
  days: StudyHistoryDayPoint[];
  windowDays: number;
  target: number;
  totalStudied: number;
  activeDays: number;
  goalMetDays: number;
  dailyAverage: number;
  consistencyPercent: number;
  bestDay: { dateKey: string; fullLabel: string; count: number } | null;
}

export function buildStudyHistorySeries(
  goal: DailyGoalState,
  windowDays = 30,
  now: Date = new Date()
): StudyHistorySummary {
  const safeDays = Math.max(7, Math.min(90, Math.floor(windowDays)));
  const target = Math.max(1, goal.targetPerDay || 2);
  const days: StudyHistoryDayPoint[] = [];

  let cumulative = 0;
  let activeDays = 0;
  let goalMetDays = 0;
  let bestDay: StudyHistorySummary['bestDay'] = null;

  for (let offset = -(safeDays - 1); offset <= 0; offset++) {
    const d = addDays(now, offset);
    const dateKey = getLocalDateKey(d);
    const mishnahIds = goal.history[dateKey] ?? [];
    const count = mishnahIds.length;
    const met = count >= target;
    const weekday = DAY_NAMES[d.getDay()];
    const shortLabel = `${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`;
    const fullLabel = `${weekday}, ${shortLabel}`;

    cumulative += count;
    if (count > 0) activeDays++;
    if (met) goalMetDays++;
    if (count > 0 && (!bestDay || count >= bestDay.count)) {
      bestDay = { dateKey, fullLabel, count };
    }

    days.push({
      dateKey,
      shortLabel,
      fullLabel,
      weekday,
      count,
      target,
      met,
      cumulative,
      mishnahIds,
      isToday: offset === 0,
    });
  }

  return {
    days,
    windowDays: safeDays,
    target,
    totalStudied: cumulative,
    activeDays,
    goalMetDays,
    dailyAverage: Number((cumulative / safeDays).toFixed(1)),
    consistencyPercent: Math.round((goalMetDays / safeDays) * 100),
    bestDay,
  };
}

