import catalogRaw from '../data/catalog.json';
import offlineSeedRaw from '../data/offlineSeed.json';
import type { ChapterData, MishnahItem, OrderInfo, TractateInfo } from '../types/mishnah';
import { extractFirstHebrewLetter, numberToHebrew } from '../utils/hebrewUtils';

export const MISHNAH_ORDERS: OrderInfo[] = catalogRaw as OrderInfo[];

export const ALL_TRACTATES: TractateInfo[] = MISHNAH_ORDERS.flatMap((o) => o.tractates);

export const TRACTATE_BY_SLUG: Record<string, TractateInfo> = Object.fromEntries(
  ALL_TRACTATES.map((t) => [t.sefariaSlug, t])
);

export const ORDER_BY_ID: Record<string, OrderInfo> = Object.fromEntries(
  MISHNAH_ORDERS.map((o) => [o.id, o])
);

export const TOTAL_TRACTATES = ALL_TRACTATES.length;
export const TOTAL_CHAPTERS = ALL_TRACTATES.reduce((sum, t) => sum + t.chapters, 0);
export const TOTAL_MISHNAYOT = ALL_TRACTATES.reduce((sum, t) => sum + t.mishnayotCount, 0);

export interface AdjacentChapterRef {
  slug: string;
  tractateName: string;
  chapter: number;
  isDifferentTractate: boolean;
}

export function getAdjacentChapter(
  slug: string,
  chapter: number,
  direction: 'prev' | 'next'
): AdjacentChapterRef | null {
  const idx = ALL_TRACTATES.findIndex((t) => t.sefariaSlug === slug);
  if (idx < 0) return null;
  const current = ALL_TRACTATES[idx];

  if (direction === 'prev') {
    if (chapter > 1) {
      return {
        slug: current.sefariaSlug,
        tractateName: current.name,
        chapter: chapter - 1,
        isDifferentTractate: false,
      };
    }
    if (idx > 0) {
      const prevTractate = ALL_TRACTATES[idx - 1];
      return {
        slug: prevTractate.sefariaSlug,
        tractateName: prevTractate.name,
        chapter: prevTractate.chapters,
        isDifferentTractate: true,
      };
    }
    return null;
  }

  if (chapter < current.chapters) {
    return {
      slug: current.sefariaSlug,
      tractateName: current.name,
      chapter: chapter + 1,
      isDifferentTractate: false,
    };
  }
  if (idx < ALL_TRACTATES.length - 1) {
    const nextTractate = ALL_TRACTATES[idx + 1];
    return {
      slug: nextTractate.sefariaSlug,
      tractateName: nextTractate.name,
      chapter: 1,
      isDifferentTractate: true,
    };
  }
  return null;
}

const BUNDLED_CHAPTERS: Record<string, ChapterData> = Object.fromEntries(
  Object.entries(offlineSeedRaw as Record<string, ChapterData>).map(([k, v]) => [
    k,
    { ...v, isBundled: true },
  ])
);

const DB_NAME = 'seder-mishnah-offline';
const DB_VERSION = 1;
const STORE_CHAPTERS = 'chapters';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_CHAPTERS)) {
        db.createObjectStore(STORE_CHAPTERS, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export function stripSefariaHtml(input: unknown): string {
  if (!input) return '';
  if (Array.isArray(input)) {
    return input.map(stripSefariaHtml).filter(Boolean).join('\n');
  }
  return String(input)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function getChapterFromCache(key: string): Promise<ChapterData | null> {
  try {
    const db = await openDB();
    const record = await new Promise<ChapterData | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_CHAPTERS, 'readonly');
      const store = tx.objectStore(STORE_CHAPTERS);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result as ChapterData | undefined);
      req.onerror = () => reject(req.error);
    });
    if (record) return record;
  } catch {
    // Fall back to bundled chapters if IndexedDB is unavailable
  }
  return BUNDLED_CHAPTERS[key] ?? null;
}

export async function saveChaptersToCache(chapters: ChapterData[]): Promise<void> {
  if (chapters.length === 0) return;
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CHAPTERS, 'readwrite');
      const store = tx.objectStore(STORE_CHAPTERS);
      const now = Date.now();
      for (const ch of chapters) {
        store.put({ ...ch, cachedAt: ch.cachedAt ?? now });
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

export async function getCachedChapterKeys(): Promise<Set<string>> {
  const keys = new Set<string>(Object.keys(BUNDLED_CHAPTERS));
  try {
    const db = await openDB();
    const dbKeys = await new Promise<string[]>((resolve, reject) => {
      const tx = db.transaction(STORE_CHAPTERS, 'readonly');
      const store = tx.objectStore(STORE_CHAPTERS);
      const req = store.getAllKeys();
      req.onsuccess = () => resolve(req.result.map(String));
      req.onerror = () => reject(req.error);
    });
    for (const k of dbKeys) keys.add(k);
  } catch {
    // Return bundled keys only
  }
  return keys;
}

export async function clearOfflineCache(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CHAPTERS, 'readwrite');
      tx.objectStore(STORE_CHAPTERS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}

async function fetchJsonWithRetry(url: string, signal?: AbortSignal): Promise<Record<string, unknown> | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const res = await fetch(url, { signal });
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 1400 * (attempt + 1)));
      continue;
    }
    if (!res.ok) return null;
    const text = await res.text();
    try {
      return JSON.parse(text) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
  return null;
}

function getExplanationSlug(slug: string): string {
  return slug === 'Pirkei_Avot'
    ? 'English_Explanation_of_Pirkei_Avot'
    : `English_Explanation_of_${slug}`;
}

export async function loadChapter(
  sefariaSlug: string,
  chapter: number,
  options?: { forceRefresh?: boolean; signal?: AbortSignal }
): Promise<ChapterData> {
  const key = `${sefariaSlug}.${chapter}`;
  if (!options?.forceRefresh) {
    const cached = await getChapterFromCache(key);
    if (cached && cached.mishnayot.length > 0) {
      return cached;
    }
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error(
      'This chapter has not been saved for offline reading yet. Connect to the internet or download this Order in the Offline tab.'
    );
  }

  const baseUrl = `https://www.sefaria.org/api/texts/${encodeURIComponent(sefariaSlug)}.${chapter}?context=0&commentary=0&pad=0`;
  const data = await fetchJsonWithRetry(baseUrl, options?.signal);
  if (!data || (!data.he && !data.text)) {
    throw new Error(`Unable to load ${sefariaSlug.replace(/_/g, ' ')} Chapter ${chapter}.`);
  }

  // Fetch Kehati-style English explanation (Joshua Kulp Mishnah Yomit) & Bartenura commentary in parallel
  const explUrl = `https://www.sefaria.org/api/texts/${encodeURIComponent(getExplanationSlug(sefariaSlug))}.${chapter}?context=0&commentary=0&pad=0`;
  const bartUrl = `https://www.sefaria.org/api/texts/${encodeURIComponent(`Bartenura_on_${sefariaSlug}`)}.${chapter}?context=0&commentary=0&pad=0`;

  const [explData, bartData] = await Promise.all([
    fetchJsonWithRetry(explUrl, options?.signal).catch(() => null),
    fetchJsonWithRetry(bartUrl, options?.signal).catch(() => null),
  ]);

  const heArr = Array.isArray(data.he) ? data.he : data.he ? [data.he] : [];
  const enArr = Array.isArray(data.text) ? data.text : data.text ? [data.text] : [];
  const explArr = Array.isArray(explData?.text) ? explData.text : [];
  const bartEnArr = Array.isArray(bartData?.text) ? bartData.text : [];
  const bartHeArr = Array.isArray(bartData?.he) ? bartData.he : [];

  const count = Math.max(heArr.length, enArr.length);
  const mishnayot: MishnahItem[] = [];

  for (let i = 0; i < count; i++) {
    const he = stripSefariaHtml(heArr[i]);
    const en = stripSefariaHtml(enArr[i]);
    const kulpExpl = stripSefariaHtml(explArr[i]);
    const bartEn = stripSefariaHtml(bartEnArr[i]);
    const bartenuraHe = stripSefariaHtml(bartHeArr[i]);
    const explanation = kulpExpl || bartEn || '';

    mishnayot.push({
      number: i + 1,
      he,
      en,
      explanation,
      bartenuraHe,
      firstLetter: extractFirstHebrewLetter(he),
    });
  }

  const tractate = TRACTATE_BY_SLUG[sefariaSlug];
  const chapterData: ChapterData = {
    key,
    sefariaSlug,
    chapter,
    enRef: (data.ref as string) || `${tractate?.name ?? sefariaSlug.replace(/_/g, ' ')} ${chapter}`,
    heRef:
      (data.heRef as string) ||
      `${tractate?.heName ?? ''} פרק ${numberToHebrew(chapter)}`,
    mishnayot,
    cachedAt: Date.now(),
  };

  await saveChaptersToCache([chapterData]);
  return chapterData;
}

/**
 * Downloads an entire tractate in 1-2 API calls and saves all chapters to IndexedDB.
 */
export async function downloadTractateOffline(
  tractate: TractateInfo,
  options?: { includeCommentary?: boolean; signal?: AbortSignal }
): Promise<number> {
  const url = `https://www.sefaria.org/api/texts/${encodeURIComponent(tractate.sefariaSlug)}?context=0&commentary=0&pad=0`;
  const data = await fetchJsonWithRetry(url, options?.signal);
  if (!data || !Array.isArray(data.he)) {
    throw new Error(`Could not download ${tractate.name}`);
  }

  let explData: Record<string, unknown> | null = null;
  if (options?.includeCommentary !== false) {
    await new Promise((r) => setTimeout(r, 250));
    const explUrl = `https://www.sefaria.org/api/texts/${encodeURIComponent(getExplanationSlug(tractate.sefariaSlug))}?context=0&commentary=0&pad=0`;
    explData = await fetchJsonWithRetry(explUrl, options?.signal).catch(() => null);
  }

  const heChs = data.he as unknown[];
  const enChs = Array.isArray(data.text) ? (data.text as unknown[]) : [];
  const kChs = Array.isArray(explData?.text) ? (explData.text as unknown[]) : [];
  const totalChs = Math.max(heChs.length, enChs.length);
  const toSave: ChapterData[] = [];

  for (let c = 0; c < totalChs; c++) {
    const heArr = Array.isArray(heChs[c]) ? (heChs[c] as unknown[]) : [];
    const enArr = Array.isArray(enChs[c]) ? (enChs[c] as unknown[]) : [];
    const kArr = Array.isArray(kChs[c]) ? (kChs[c] as unknown[]) : [];
    const mCount = Math.max(heArr.length, enArr.length);
    const mishnayot: MishnahItem[] = [];

    for (let i = 0; i < mCount; i++) {
      const he = stripSefariaHtml(heArr[i]);
      const en = stripSefariaHtml(enArr[i]);
      const explanation = stripSefariaHtml(kArr[i]);
      mishnayot.push({
        number: i + 1,
        he,
        en,
        explanation,
        firstLetter: extractFirstHebrewLetter(he),
      });
    }

    const chNum = c + 1;
    toSave.push({
      key: `${tractate.sefariaSlug}.${chNum}`,
      sefariaSlug: tractate.sefariaSlug,
      chapter: chNum,
      enRef: `${tractate.sefariaTitle} ${chNum}`,
      heRef: `${tractate.heName} פרק ${numberToHebrew(chNum)}`,
      mishnayot,
      cachedAt: Date.now(),
    });
  }

  await saveChaptersToCache(toSave);
  return toSave.length;
}

export interface LetterMishnahCandidate {
  sefariaSlug: string;
  tractateName: string;
  tractateHeName: string;
  chapter: number;
  mishnahNumber: number;
  he: string;
  en: string;
  explanation?: string;
  firstLetter: string;
  isTraditionalMikvaot: boolean;
}

/**
 * Returns an index of all locally available (bundled + IndexedDB cached) Mishnayot grouped by starting Hebrew letter.
 */
export async function getOfflineMishnayotByLetter(): Promise<
  Record<string, LetterMishnahCandidate[]>
> {
  const chapterMap = new Map<string, ChapterData>();
  for (const [k, v] of Object.entries(BUNDLED_CHAPTERS)) {
    chapterMap.set(k, v);
  }

  try {
    const db = await openDB();
    const allStored = await new Promise<ChapterData[]>((resolve, reject) => {
      const tx = db.transaction(STORE_CHAPTERS, 'readonly');
      const req = tx.objectStore(STORE_CHAPTERS).getAll();
      req.onsuccess = () => resolve(req.result as ChapterData[]);
      req.onerror = () => reject(req.error);
    });
    for (const ch of allStored) {
      chapterMap.set(ch.key, ch);
    }
  } catch {
    // Use bundled chapters only
  }

  const byLetter: Record<string, LetterMishnahCandidate[]> = {};

  for (const ch of chapterMap.values()) {
    const tractate = TRACTATE_BY_SLUG[ch.sefariaSlug];
    const tractateName = tractate?.name ?? ch.sefariaSlug.replace(/^Mishnah_/, '').replace(/_/g, ' ');
    const tractateHeName = tractate?.heName ?? ch.heRef.split(' ')[0] ?? '';

    for (const m of ch.mishnayot) {
      const letter = m.firstLetter || extractFirstHebrewLetter(m.he);
      if (!letter) continue;
      if (!byLetter[letter]) byLetter[letter] = [];
      byLetter[letter].push({
        sefariaSlug: ch.sefariaSlug,
        tractateName,
        tractateHeName,
        chapter: ch.chapter,
        mishnahNumber: m.number,
        he: m.he,
        en: m.en,
        explanation: m.explanation,
        firstLetter: letter,
        isTraditionalMikvaot: ch.sefariaSlug === 'Mishnah_Mikvaot' && ch.chapter === 7,
      });
    }
  }

  // Sort candidates so Mikvaot 7, Pirkei Avot, and Berakhot appear first as dignified defaults
  const priorityOrder = (slug: string, ch: number): number => {
    if (slug === 'Mishnah_Mikvaot' && ch === 7) return 0;
    if (slug === 'Pirkei_Avot') return 1;
    if (slug === 'Mishnah_Berakhot') return 2;
    if (slug === 'Mishnah_Peah') return 3;
    return 4;
  };

  for (const letter of Object.keys(byLetter)) {
    byLetter[letter].sort((a, b) => {
      const pa = priorityOrder(a.sefariaSlug, a.chapter);
      const pb = priorityOrder(b.sefariaSlug, b.chapter);
      if (pa !== pb) return pa - pb;
      if (a.tractateName !== b.tractateName) return a.tractateName.localeCompare(b.tractateName);
      if (a.chapter !== b.chapter) return a.chapter - b.chapter;
      return a.mishnahNumber - b.mishnahNumber;
    });
  }

  return byLetter;
}

/**
 * Returns every locally available (bundled + IndexedDB cached) ChapterData sorted in canonical Six Orders order.
 */
export async function getAllOfflineChapters(): Promise<ChapterData[]> {
  const chapterMap = new Map<string, ChapterData>();
  for (const [k, v] of Object.entries(BUNDLED_CHAPTERS)) {
    chapterMap.set(k, v);
  }

  try {
    const db = await openDB();
    const allStored = await new Promise<ChapterData[]>((resolve, reject) => {
      const tx = db.transaction(STORE_CHAPTERS, 'readonly');
      const req = tx.objectStore(STORE_CHAPTERS).getAll();
      req.onsuccess = () => resolve(req.result as ChapterData[]);
      req.onerror = () => reject(req.error);
    });
    for (const ch of allStored) {
      chapterMap.set(ch.key, ch);
    }
  } catch {
    // Use bundled chapters only
  }

  const slugOrder = new Map<string, number>(
    ALL_TRACTATES.map((t, idx) => [t.sefariaSlug, idx])
  );

  return Array.from(chapterMap.values()).sort((a, b) => {
    const sa = slugOrder.get(a.sefariaSlug) ?? 999;
    const sb = slugOrder.get(b.sefariaSlug) ?? 999;
    if (sa !== sb) return sa - sb;
    return a.chapter - b.chapter;
  });
}

export interface OfflineMishnahLookup {
  mishnahId: string;
  sefariaSlug: string;
  tractateName: string;
  tractateHeName: string;
  chapter: number;
  mishnah: MishnahItem;
}

/**
 * Looks up a single Mishnah from IndexedDB cache or bundled seed by canonical ID (e.g. "Mishnah_Berakhot.1.1").
 */
export async function getOfflineMishnahById(
  mishnahId: string
): Promise<OfflineMishnahLookup | null> {
  const parts = mishnahId.split('.');
  if (parts.length !== 3) return null;
  const [slug, chStr, mStr] = parts;
  const chapter = Number(chStr);
  const mNum = Number(mStr);
  if (!Number.isFinite(chapter) || !Number.isFinite(mNum)) return null;

  const chData = await getChapterFromCache(`${slug}.${chapter}`);
  if (!chData) return null;
  const mishnah = chData.mishnayot.find((m) => m.number === mNum);
  if (!mishnah) return null;
  const tractate = TRACTATE_BY_SLUG[slug];

  return {
    mishnahId,
    sefariaSlug: slug,
    tractateName: tractate?.name ?? slug.replace(/^Mishnah_/, '').replace(/_/g, ' '),
    tractateHeName: tractate?.heName ?? '',
    chapter,
    mishnah,
  };
}

