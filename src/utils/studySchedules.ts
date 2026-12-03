import { ALL_TRACTATES, ORDER_BY_ID, TRACTATE_BY_SLUG } from '../services/offlineStore';
import type { ChazarahRecord, DailyGoalState, StudyPlan, TractateInfo } from '../types/mishnah';
import { getLocalDateKey } from './studyGoal';

export interface MishnahCitationRef {
  mishnahId: string;
  sefariaSlug: string;
  tractateName: string;
  tractateHeName: string;
  orderName: string;
  chapter: number;
  mishnahNumber: number;
}

export interface MishnahYomitToday {
  dateKey: string;
  cycleNumber: number;
  dayInCycle: number;
  totalCycleDays: number;
  items: [MishnahCitationRef, MishnahCitationRef];
}

export interface PerekYomiToday {
  dateKey: string;
  sefariaSlug: string;
  tractateName: string;
  tractateHeName: string;
  orderName: string;
  chapter: number;
  mishnayotCount: number;
  dayInCycle: number;
  totalChapters: number;
}

// Flat canonical index of every Mishnah across the Six Orders (built once lazily)
let cachedAllMishnayot: MishnahCitationRef[] | null = null;

function getAllCanonicalMishnayot(): MishnahCitationRef[] {
  if (cachedAllMishnayot) return cachedAllMishnayot;
  const list: MishnahCitationRef[] = [];
  for (const tractate of ALL_TRACTATES) {
    const orderName = ORDER_BY_ID[tractate.orderId]?.name ?? '';
    for (let chIdx = 0; chIdx < tractate.chapters; chIdx++) {
      const chNum = chIdx + 1;
      const len = tractate.chapterLengths[chIdx] || 1;
      for (let mNum = 1; mNum <= len; mNum++) {
        list.push({
          mishnahId: `${tractate.sefariaSlug}.${chNum}.${mNum}`,
          sefariaSlug: tractate.sefariaSlug,
          tractateName: tractate.name,
          tractateHeName: tractate.heName,
          orderName,
          chapter: chNum,
          mishnahNumber: mNum,
        });
      }
    }
  }
  cachedAllMishnayot = list;
  return list;
}

interface CanonicalChapterRef {
  sefariaSlug: string;
  tractateName: string;
  tractateHeName: string;
  orderName: string;
  chapter: number;
  mishnayotCount: number;
}

let cachedAllChapters: CanonicalChapterRef[] | null = null;

function getAllCanonicalChapters(): CanonicalChapterRef[] {
  if (cachedAllChapters) return cachedAllChapters;
  const list: CanonicalChapterRef[] = [];
  for (const tractate of ALL_TRACTATES) {
    const orderName = ORDER_BY_ID[tractate.orderId]?.name ?? '';
    for (let chIdx = 0; chIdx < tractate.chapters; chIdx++) {
      list.push({
        sefariaSlug: tractate.sefariaSlug,
        tractateName: tractate.name,
        tractateHeName: tractate.heName,
        orderName,
        chapter: chIdx + 1,
        mishnayotCount: tractate.chapterLengths[chIdx] || 1,
      });
    }
  }
  cachedAllChapters = list;
  return list;
}

function daysBetweenLocalDates(startY: number, startM: number, startD: number, date: Date): number {
  const startUtc = Date.UTC(startY, startM - 1, startD);
  const currentUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor((currentUtc - startUtc) / 86400000);
}

/**
 * Computes today's official Mishnah Yomit (2 Mishnayot/day) using Cycle 14 anchor:
 * March 22, 2021 (9 Nisan 5781) = Berakhot 1:1–2.
 */
export function getMishnahYomitForDate(now: Date = new Date()): MishnahYomitToday {
  const all = getAllCanonicalMishnayot();
  const totalDays = Math.ceil(all.length / 2);
  const elapsed = daysBetweenLocalDates(2021, 3, 22, now);
  const cycleOffset = Math.floor(elapsed / totalDays);
  const dayIndex = ((elapsed % totalDays) + totalDays) % totalDays;
  const firstIdx = (dayIndex * 2) % all.length;
  const secondIdx = (firstIdx + 1) % all.length;

  return {
    dateKey: getLocalDateKey(now),
    cycleNumber: 14 + cycleOffset,
    dayInCycle: dayIndex + 1,
    totalCycleDays: totalDays,
    items: [all[firstIdx], all[secondIdx]],
  };
}

/**
 * Computes today's Perek Yomi (1 chapter/day across all 525 chapters of the Mishnah).
 * Anchored on Jan 1, 2025 = Berakhot Chapter 1.
 */
export function getPerekYomiForDate(now: Date = new Date()): PerekYomiToday {
  const chapters = getAllCanonicalChapters();
  const elapsed = daysBetweenLocalDates(2025, 1, 1, now);
  const idx = ((elapsed % chapters.length) + chapters.length) % chapters.length;
  const ch = chapters[idx];
  return {
    dateKey: getLocalDateKey(now),
    ...ch,
    dayInCycle: idx + 1,
    totalChapters: chapters.length,
  };
}

function getTractatesForPlan(plan: Pick<StudyPlan, 'scopeType' | 'scopeId'>): TractateInfo[] {
  if (plan.scopeType === 'shas') return ALL_TRACTATES;
  if (plan.scopeType === 'order') {
    return ORDER_BY_ID[plan.scopeId]?.tractates ?? [];
  }
  const t = TRACTATE_BY_SLUG[plan.scopeId];
  return t ? [t] : [];
}

export interface EvaluatedStudyPlan {
  plan: StudyPlan;
  scopeLabel: string;
  totalMishnayot: number;
  studiedCount: number;
  remainingCount: number;
  percentComplete: number;
  daysRemaining: number;
  requiredPerDay: number;
  status: 'completed' | 'on-track' | 'overdue';
  nextUnstudied: MishnahCitationRef | null;
}

export function evaluateStudyPlan(
  plan: StudyPlan,
  studiedIds: Set<string>,
  now: Date = new Date()
): EvaluatedStudyPlan {
  const tractates = getTractatesForPlan(plan);
  let totalMishnayot = 0;
  let studiedCount = 0;
  let nextUnstudied: MishnahCitationRef | null = null;

  for (const tractate of tractates) {
    const orderName = ORDER_BY_ID[tractate.orderId]?.name ?? '';
    for (let chIdx = 0; chIdx < tractate.chapters; chIdx++) {
      const chNum = chIdx + 1;
      const len = tractate.chapterLengths[chIdx] || 1;
      for (let mNum = 1; mNum <= len; mNum++) {
        totalMishnayot++;
        const id = `${tractate.sefariaSlug}.${chNum}.${mNum}`;
        if (studiedIds.has(id)) {
          studiedCount++;
        } else if (!nextUnstudied) {
          nextUnstudied = {
            mishnahId: id,
            sefariaSlug: tractate.sefariaSlug,
            tractateName: tractate.name,
            tractateHeName: tractate.heName,
            orderName,
            chapter: chNum,
            mishnahNumber: mNum,
          };
        }
      }
    }
  }

  const remainingCount = Math.max(0, totalMishnayot - studiedCount);
  const percentComplete =
    totalMishnayot > 0 ? Math.round((studiedCount / totalMishnayot) * 100) : 0;

  const [ty, tm, td] = plan.targetDate.split('-').map(Number);
  const targetUtc = Date.UTC(ty || now.getFullYear(), (tm || 1) - 1, td || 1);
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const rawDaysRemaining = Math.floor((targetUtc - todayUtc) / 86400000) + 1; // inclusive of today
  const daysRemaining = Math.max(0, rawDaysRemaining);

  let status: EvaluatedStudyPlan['status'] = 'on-track';
  if (remainingCount === 0 && totalMishnayot > 0) {
    status = 'completed';
  } else if (rawDaysRemaining <= 0) {
    status = 'overdue';
  }

  const requiredPerDay =
    remainingCount === 0
      ? 0
      : daysRemaining > 0
      ? Math.ceil(remainingCount / daysRemaining)
      : remainingCount;

  let scopeLabel = 'Complete Shas Mishnayot';
  if (plan.scopeType === 'order') {
    scopeLabel = ORDER_BY_ID[plan.scopeId]?.fullName ?? plan.scopeId;
  } else if (plan.scopeType === 'tractate') {
    scopeLabel = `Tractate ${TRACTATE_BY_SLUG[plan.scopeId]?.name ?? plan.scopeId}`;
  }

  return {
    plan,
    scopeLabel,
    totalMishnayot,
    studiedCount,
    remainingCount,
    percentComplete,
    daysRemaining,
    requiredPerDay,
    status,
    nextUnstudied,
  };
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + days);
  return getLocalDateKey(dt);
}

export function dateKeyFromOffset(daysFromToday: number, now: Date = new Date()): string {
  const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysFromToday);
  return getLocalDateKey(dt);
}

// Spaced-Repetition Chazarah intervals (days): Next Day -> 1 Week -> 1 Month -> 3 Months
export const CHAZARAH_INTERVALS = [1, 7, 30, 90] as const;

export function getChazarahStageLabel(reviewCount: number): string {
  if (reviewCount <= 0) return '1-Day Review';
  if (reviewCount === 1) return '7-Day Review';
  if (reviewCount === 2) return '30-Day Review';
  return '90-Day Review';
}

export interface ChazarahQueueItem {
  mishnahId: string;
  sefariaSlug: string;
  tractateName: string;
  tractateHeName: string;
  chapter: number;
  mishnahNumber: number;
  studiedDateKey: string;
  reviewCount: number;
  nextDueDate: string;
  stageLabel: string;
  isDue: boolean;
  daysUntilDue: number;
}

export interface ChazarahQueueSummary {
  dueNow: ChazarahQueueItem[];
  upcoming: ChazarahQueueItem[];
  totalTracked: number;
  totalReviewsCompleted: number;
}

export function buildChazarahQueue(
  dailyGoal: DailyGoalState,
  studiedIds: Set<string>,
  records: Record<string, ChazarahRecord>,
  now: Date = new Date()
): ChazarahQueueSummary {
  const todayKey = getLocalDateKey(now);
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());

  // Map each mishnahId to its earliest/latest recorded study date in dailyGoal.history
  const studiedDateMap = new Map<string, string>();
  const sortedDates = Object.keys(dailyGoal.history).sort();
  for (const dateKey of sortedDates) {
    const ids = dailyGoal.history[dateKey] ?? [];
    for (const id of ids) {
      studiedDateMap.set(id, dateKey);
    }
  }

  const allItems: ChazarahQueueItem[] = [];
  let totalReviewsCompleted = 0;

  for (const mishnahId of studiedIds) {
    const parts = mishnahId.split('.');
    if (parts.length !== 3) continue;
    const [slug, chStr, mStr] = parts;
    const chapter = Number(chStr);
    const mishnahNumber = Number(mStr);
    if (!Number.isFinite(chapter) || !Number.isFinite(mishnahNumber)) continue;

    const tractate = TRACTATE_BY_SLUG[slug];
    const rec = records[mishnahId];
    const studiedDateKey = studiedDateMap.get(mishnahId) ?? todayKey;
    const reviewCount = rec?.reviewCount ?? 0;
    totalReviewsCompleted += reviewCount;

    const nextDueDate =
      rec?.nextDueDate ?? addDaysToDateKey(studiedDateKey, CHAZARAH_INTERVALS[0]);

    const [dy, dm, dd] = nextDueDate.split('-').map(Number);
    const dueUtc = Date.UTC(dy || now.getFullYear(), (dm || 1) - 1, dd || 1);
    const daysUntilDue = Math.floor((dueUtc - todayUtc) / 86400000);

    allItems.push({
      mishnahId,
      sefariaSlug: slug,
      tractateName: tractate?.name ?? slug.replace(/^Mishnah_/, '').replace(/_/g, ' '),
      tractateHeName: tractate?.heName ?? '',
      chapter,
      mishnahNumber,
      studiedDateKey,
      reviewCount,
      nextDueDate,
      stageLabel: getChazarahStageLabel(reviewCount),
      isDue: daysUntilDue <= 0,
      daysUntilDue,
    });
  }

  allItems.sort((a, b) => {
    if (a.daysUntilDue !== b.daysUntilDue) return a.daysUntilDue - b.daysUntilDue;
    if (a.tractateName !== b.tractateName) return a.tractateName.localeCompare(b.tractateName);
    if (a.chapter !== b.chapter) return a.chapter - b.chapter;
    return a.mishnahNumber - b.mishnahNumber;
  });

  return {
    dueNow: allItems.filter((i) => i.isDue),
    upcoming: allItems.filter((i) => !i.isDue),
    totalTracked: allItems.length,
    totalReviewsCompleted,
  };
}

export function advanceChazarahRecord(
  records: Record<string, ChazarahRecord>,
  mishnahId: string,
  now: Date = new Date()
): Record<string, ChazarahRecord> {
  const todayKey = getLocalDateKey(now);
  const existing = records[mishnahId];
  const nextReviewCount = (existing?.reviewCount ?? 0) + 1;
  const intervalIdx = Math.min(CHAZARAH_INTERVALS.length - 1, nextReviewCount);
  const nextDueDate = addDaysToDateKey(todayKey, CHAZARAH_INTERVALS[intervalIdx]);

  return {
    ...records,
    [mishnahId]: {
      mishnahId,
      reviewCount: nextReviewCount,
      lastReviewedAt: todayKey,
      nextDueDate,
    },
  };
}
