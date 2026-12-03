import { stripSefariaHtml } from './offlineStore';

export type MefareshId =
  | 'bartenura'
  | 'rambam'
  | 'tosafot-yom-tov'
  | 'ikar-tosafot-yom-tov'
  | 'yachin';

export interface MefareshMeta {
  id: MefareshId;
  label: string;
  hebrewLabel: string;
  authorEra: string;
  getSefariaRef: (slug: string, chapter: number, mishnah: number) => string;
}

export const MEFORSHIM_CATALOG: MefareshMeta[] = [
  {
    id: 'bartenura',
    label: 'Bartenura',
    hebrewLabel: 'ר״ע מברטנורא',
    authorEra: 'R. Ovadia of Bartenura (1445–1515)',
    getSefariaRef: (slug, ch, m) => `Bartenura_on_${slug}.${ch}.${m}`,
  },
  {
    id: 'rambam',
    label: 'Rambam',
    hebrewLabel: 'פירוש הרמב״ם',
    authorEra: 'Maimonides (1138–1204)',
    getSefariaRef: (slug, ch, m) => `Rambam_on_${slug}.${ch}.${m}`,
  },
  {
    id: 'tosafot-yom-tov',
    label: 'Tosafot Yom Tov',
    hebrewLabel: 'תוספות יום טוב',
    authorEra: 'R. Yom-Tov Lipmann Heller (1579–1654)',
    getSefariaRef: (slug, ch, m) => `Tosafot_Yom_Tov_on_${slug}.${ch}.${m}`,
  },
  {
    id: 'ikar-tosafot-yom-tov',
    label: 'Ikar Tosafot Yom Tov',
    hebrewLabel: 'עיקר תוס׳ יו״ט',
    authorEra: 'Concise Digest (18th c.)',
    getSefariaRef: (slug, ch, m) => `Ikar_Tosafot_Yom_Tov_on_${slug}.${ch}.${m}`,
  },
  {
    id: 'yachin',
    label: 'Yachin (Tiferet Yisrael)',
    hebrewLabel: 'יכין · תפארת ישראל',
    authorEra: 'R. Yisrael Lifschutz (1782–1860)',
    getSefariaRef: (slug, ch, m) => `Yachin_on_${slug}.${ch}.${m}`,
  },
];

export interface MefareshTextResult {
  key: string;
  mefareshId: MefareshId;
  ref: string;
  he: string[];
  en: string[];
  fetchedAt: number;
}

export type CrossRefGroup =
  | 'Talmud Bavli'
  | 'Talmud Yerushalmi'
  | 'Mishneh Torah'
  | 'Shulchan Aruch'
  | 'Tosefta'
  | 'Tanakh';

export interface CrossReferenceItem {
  id: string;
  group: CrossRefGroup;
  ref: string;
  heRef: string;
  sefariaUrl: string;
  category: string;
}

export interface CrossReferencePreview {
  ref: string;
  heRef: string;
  he: string;
  en: string;
}

const DB_NAME = 'seder-mishnah-resources';
const DB_VERSION = 1;
const STORE_KV = 'resource_cache';

let resDbPromise: Promise<IDBDatabase> | null = null;

function openResourceDB(): Promise<IDBDatabase> {
  if (resDbPromise) return resDbPromise;
  resDbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return resDbPromise;
}

async function readCache<T>(key: string): Promise<T | null> {
  try {
    const db = await openResourceDB();
    const record = await new Promise<{ key: string; value: T } | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readonly');
      const req = tx.objectStore(STORE_KV).get(key);
      req.onsuccess = () => resolve(req.result as { key: string; value: T } | undefined);
      req.onerror = () => reject(req.error);
    });
    return record ? record.value : null;
  } catch {
    return null;
  }
}

async function writeCache<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openResourceDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).put({ key, value, savedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore private-mode / quota errors gracefully
  }
}

function normalizeParagraphs(input: unknown): string[] {
  if (!input) return [];
  if (Array.isArray(input)) {
    return input
      .flatMap((item) => normalizeParagraphs(item))
      .map((s) => s.trim())
      .filter(Boolean);
  }
  const clean = stripSefariaHtml(input);
  return clean ? [clean] : [];
}

/**
 * Fetches a classic Mefaresh commentary for a single Mishnah from Sefaria, caching results in IndexedDB.
 */
export async function fetchMefareshForMishnah(
  mefareshId: MefareshId,
  slug: string,
  chapter: number,
  mishnah: number
): Promise<MefareshTextResult> {
  const meta = MEFORSHIM_CATALOG.find((m) => m.id === mefareshId);
  if (!meta) {
    throw new Error('Unknown commentary');
  }
  const sefariaRef = meta.getSefariaRef(slug, chapter, mishnah);
  const cacheKey = `mefaresh:${sefariaRef}`;

  const cached = await readCache<MefareshTextResult>(cacheKey);
  if (cached) return cached;

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error(
      'Offline: Connect to the internet once to fetch and save this commentary locally.'
    );
  }

  const url = `https://www.sefaria.org/api/texts/${encodeURIComponent(sefariaRef)}?context=0&commentary=0&pad=0`;
  const res = await fetch(url);
  if (!res.ok) {
    return {
      key: cacheKey,
      mefareshId,
      ref: sefariaRef,
      he: [],
      en: [],
      fetchedAt: Date.now(),
    };
  }

  const data = (await res.json()) as Record<string, unknown>;
  const result: MefareshTextResult = {
    key: cacheKey,
    mefareshId,
    ref: (data.ref as string) || sefariaRef.replace(/_/g, ' '),
    he: normalizeParagraphs(data.he),
    en: normalizeParagraphs(data.text),
    fetchedAt: Date.now(),
  };

  await writeCache(cacheKey, result);
  return result;
}

function classifyLink(raw: Record<string, unknown>): CrossRefGroup | null {
  const category = String(raw.category || '');
  const collectiveTitle = String(
    (raw.collectiveTitle as { en?: string } | undefined)?.en || raw.index_title || ''
  );
  const ref = String(raw.ref || '');

  if (category === 'Talmud') {
    if (collectiveTitle.includes('Jerusalem Talmud') || ref.startsWith('Jerusalem Talmud')) {
      return 'Talmud Yerushalmi';
    }
    return 'Talmud Bavli';
  }
  if (category === 'Tosefta') return 'Tosefta';
  if (category === 'Tanakh') return 'Tanakh';
  if (category === 'Halakhah') {
    if (
      collectiveTitle.includes('Mishneh Torah') ||
      ref.startsWith('Mishneh Torah')
    ) {
      return 'Mishneh Torah';
    }
    if (
      collectiveTitle.includes('Shulchan Arukh') ||
      collectiveTitle.includes('Shulchan Aruch') ||
      ref.startsWith('Shulchan Arukh')
    ) {
      return 'Shulchan Aruch';
    }
  }
  return null;
}

/**
 * Fetches authoritative Talmud Bavli, Yerushalmi, Mishneh Torah, Shulchan Aruch, Tosefta, and Tanakh
 * cross-references for a specific Mishnah via Sefaria's Links API and caches them in IndexedDB.
 */
export async function fetchCrossReferencesForMishnah(
  slug: string,
  chapter: number,
  mishnah: number
): Promise<CrossReferenceItem[]> {
  const refKey = `${slug}.${chapter}.${mishnah}`;
  const cacheKey = `links:${refKey}`;

  const cached = await readCache<CrossReferenceItem[]>(cacheKey);
  if (cached) return cached;

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error(
      'Offline: Connect to the internet once to load Talmud & Halachah cross-references for this Mishnah.'
    );
  }

  const url = `https://www.sefaria.org/api/links/${encodeURIComponent(refKey)}?with_text=0`;
  const res = await fetch(url);
  if (!res.ok) {
    return [];
  }

  const rawList = (await res.json()) as Array<Record<string, unknown>>;
  if (!Array.isArray(rawList)) return [];

  const seenRefs = new Set<string>();
  const groupedCounts: Record<CrossRefGroup, number> = {
    'Talmud Bavli': 0,
    'Talmud Yerushalmi': 0,
    'Mishneh Torah': 0,
    'Shulchan Aruch': 0,
    Tosefta: 0,
    Tanakh: 0,
  };
  const items: CrossReferenceItem[] = [];

  for (const raw of rawList) {
    const group = classifyLink(raw);
    if (!group) continue;
    const ref = String(raw.ref || '').trim();
    if (!ref || seenRefs.has(ref)) continue;
    if (groupedCounts[group] >= 6) continue;

    seenRefs.add(ref);
    groupedCounts[group]++;
    const heRef = String(raw.heRef || '');
    const urlRef = String(raw.anchorRefExpanded || ref).replace(/ /g, '_');

    items.push({
      id: `${group}:${ref}`,
      group,
      ref,
      heRef,
      sefariaUrl: `https://www.sefaria.org/${encodeURIComponent(ref.replace(/ /g, '_'))}`,
      category: String(raw.category || group),
    });
    void urlRef;
  }

  const groupOrder: CrossRefGroup[] = [
    'Talmud Bavli',
    'Mishneh Torah',
    'Shulchan Aruch',
    'Talmud Yerushalmi',
    'Tosefta',
    'Tanakh',
  ];
  items.sort((a, b) => groupOrder.indexOf(a.group) - groupOrder.indexOf(b.group));

  await writeCache(cacheKey, items);
  return items;
}

/**
 * Fetches an inline Hebrew + English preview of any linked Talmud, Rambam, Shulchan Aruch, or Tanakh source.
 */
export async function fetchCrossReferencePreview(
  ref: string
): Promise<CrossReferencePreview> {
  const cacheKey = `preview:${ref}`;
  const cached = await readCache<CrossReferencePreview>(cacheKey);
  if (cached) return cached;

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Offline: Connect to preview this linked source text.');
  }

  const normalized = ref.replace(/ /g, '_');
  const url = `https://www.sefaria.org/api/texts/${encodeURIComponent(normalized)}?context=0&commentary=0&pad=0`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Unable to load preview for this source.');
  }
  const data = (await res.json()) as Record<string, unknown>;
  const preview: CrossReferencePreview = {
    ref: (data.ref as string) || ref,
    heRef: (data.heRef as string) || '',
    he: normalizeParagraphs(data.he).slice(0, 3).join('\n\n'),
    en: normalizeParagraphs(data.text).slice(0, 3).join('\n\n'),
  };

  await writeCache(cacheKey, preview);
  return preview;
}
