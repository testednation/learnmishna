export interface TractateInfo {
  id: string;
  sefariaTitle: string;
  sefariaSlug: string;
  name: string;
  heName: string;
  chapters: number;
  chapterLengths: number[];
  mishnayotCount: number;
  orderId: string;
}

export interface OrderInfo {
  id: string;
  name: string;
  fullName: string;
  heName: string;
  meaning: string;
  tractates: TractateInfo[];
}

export interface MishnahItem {
  number: number;
  he: string;
  en: string;
  explanation?: string;
  bartenuraHe?: string;
  firstLetter: string;
}

export interface ChapterData {
  key: string; // e.g. "Mishnah_Berakhot.1"
  sefariaSlug: string;
  chapter: number;
  enRef: string;
  heRef: string;
  mishnayot: MishnahItem[];
  cachedAt?: number;
  isBundled?: boolean;
}

export interface FavoriteItem {
  id: string; // e.g. "Mishnah_Berakhot.1.1"
  sefariaSlug: string;
  tractateName: string;
  tractateHeName: string;
  chapter: number;
  mishnahNumber: number;
  he: string;
  en: string;
  explanation?: string;
  note?: string;
  savedAt: number;
}

export interface MemorialMishnahSelection {
  slotId: string;
  letter: string;
  displayLetter: string;
  isNeshamahSlot: boolean;
  sefariaSlug: string;
  tractateName: string;
  tractateHeName: string;
  chapter: number;
  mishnahNumber: number;
  he: string;
  en: string;
  explanation?: string;
  studied: boolean;
}

export interface MemorialStudySet {
  id: string;
  englishName: string;
  hebrewName: string;
  relation: 'ben' | 'bat' | 'none';
  parentEnglishName: string;
  parentHebrewName: string;
  includeNeshamah: boolean;
  includeParentLetters: boolean;
  selections: MemorialMishnahSelection[];
  createdAt: number;
  updatedAt: number;
}

export type HighlightColor = 'amber' | 'sage' | 'lapis';

export interface HighlightItem {
  id: string;
  mishnahId: string; // e.g. "Mishnah_Berakhot.1.1"
  sefariaSlug: string;
  tractateName: string;
  tractateHeName: string;
  chapter: number;
  mishnahNumber: number;
  language: 'he' | 'en' | 'full';
  quote: string;
  color: HighlightColor;
  note?: string;
  createdAt: number;
}

export type HebrewFontId =
  | 'frank-ruhl'
  | 'david-libre'
  | 'noto-serif-he'
  | 'heebo'
  | 'assistant';

export type EnglishFontId =
  | 'source-serif'
  | 'literata'
  | 'lora'
  | 'atkinson'
  | 'jakarta-sans';

export type LineSpacingId = 'compact' | 'comfortable' | 'generous';
export type BilingualLayout = 'stacked' | 'side-by-side';

export type DisplayMode = 'bilingual' | 'hebrew' | 'english';
export type AppTab = 'reader' | 'memorial' | 'favorites' | 'offline';

export interface ReaderPreferences {
  theme: 'light' | 'dark';
  displayMode: DisplayMode;
  bilingualLayout: BilingualLayout;
  showCommentary: boolean;
  fontSizeStep: number; // -2 to +3
  hebrewFont: HebrewFontId;
  englishFont: EnglishFontId;
  lineSpacing: LineSpacingId;
  lastSlug: string;
  lastChapter: number;
  lastMishnah: number;
  focusMode: boolean;
}

export interface MemorialDraft {
  englishName: string;
  hebrewName: string;
  relation: 'ben' | 'bat' | 'none';
  parentEnglishName: string;
  parentHebrewName: string;
  includeNeshamah: boolean;
  includeParentLetters: boolean;
}

export interface DailyGoalState {
  targetPerDay: number;
  history: Record<string, string[]>; // YYYY-MM-DD -> array of unique mishnah IDs studied that day
}
