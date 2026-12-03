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
  | 'bona-nova'
  | 'noto-rashi'
  | 'heebo'
  | 'assistant'
  | 'rubik';

export type EnglishFontId =
  | 'source-serif'
  | 'literata'
  | 'lora'
  | 'eb-garamond'
  | 'crimson-pro'
  | 'merriweather'
  | 'atkinson'
  | 'jakarta-sans';

export type PageThemeId = 'parchment' | 'sepia' | 'paper' | 'night';
export type AccentColorId = 'tekhelet' | 'cedar' | 'olive' | 'slate';

export type LineSpacingId = 'compact' | 'comfortable' | 'generous';
export type BilingualLayout = 'stacked' | 'side-by-side';

export type DisplayMode = 'bilingual' | 'hebrew' | 'english';
export type AppTab = 'reader' | 'stories' | 'memorial' | 'favorites' | 'offline';

export interface ReaderPreferences {
  theme: 'light' | 'dark';
  pageTheme: PageThemeId;
  accentColor: AccentColorId;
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

export type StoryCategory =
  | 'power-of-mishnah'
  | 'sages-and-avot'
  | 'lilui-nishmat'
  | 'midot-and-chesed';

export interface MishnahStory {
  id: string;
  title: string;
  subtitle: string;
  category: StoryCategory;
  sourceName: 'Chabad.org' | 'Aish.com' | 'OU Torah' | 'Torah.org';
  sourceUrl: string;
  sourceAttribution: string;
  readMinutes: number;
  relatedSlug: string;
  relatedTractate: string;
  relatedTractateHe: string;
  relatedChapter: number;
  relatedMishnah: number;
  hebrewQuote: string;
  englishQuote: string;
  paragraphs: string[];
  lesson: string;
}

export interface SharePayload {
  kind: 'mishnah' | 'chapter' | 'memorial' | 'story';
  title: string;
  subtitle?: string;
  hebrewText?: string;
  englishText?: string;
  reference: string;
  url: string;
  plainText: string;
}

export type StudyPlanScopeType = 'shas' | 'order' | 'tractate';

export interface StudyPlan {
  id: string;
  title: string;
  scopeType: StudyPlanScopeType;
  scopeId: string; // 'all' | orderId | sefariaSlug
  targetDate: string; // YYYY-MM-DD
  createdAt: number;
}

export interface ChazarahRecord {
  mishnahId: string;
  reviewCount: number; // 0 = initial study; 1 = 1d done; 2 = 7d done; 3 = 30d done; 4+ = 90d
  lastReviewedAt: string; // YYYY-MM-DD
  nextDueDate: string; // YYYY-MM-DD
}

