import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Bookmark, Download, Flame, HardDrive, MessageSquare, ScrollText } from 'lucide-react';
import { FavoritesView, type LibrarySubTab } from './components/FavoritesView';
import { FeedbackModal } from './components/FeedbackModal';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';
import { MemorialView } from './components/MemorialView';
import { MishnahReader } from './components/MishnahReader';
import { OfflineManagerView } from './components/OfflineManagerView';
import { OfflineIndicator } from './components/PWAInstallButton';
import {
  SearchReferenceModal,
  type SearchReferenceTab,
} from './components/SearchReferenceModal';
import { ShareModal } from './components/ShareModal';
import { StoriesView } from './components/StoriesView';
import { TocSidebar } from './components/TocSidebar';
import {
  getAdjacentChapter,
  getCachedChapterKeys,
  loadChapter,
  TRACTATE_BY_SLUG,
} from './services/offlineStore';
import { exportMishnayotToPdf } from './services/pdfExport';
import type {
  AppTab,
  ChapterData,
  ChazarahRecord,
  DailyGoalState,
  FavoriteItem,
  HighlightItem,
  MemorialStudySet,
  MishnahItem,
  ReaderPreferences,
  SharePayload,
  StudyPlan,
} from './types/mishnah';
import { HEBREW_LETTER_NAMES, numberToHebrew } from './utils/hebrewUtils';
import { isEditableTarget } from './utils/keyboard';
import { getEnglishFontFamily, getHebrewFontFamily } from './utils/readerFonts';
import { applyReaderAppearance } from './utils/readerThemes';
import { DEFAULT_DAILY_GOAL, recordMishnahStudyForToday } from './utils/studyGoal';
import { advanceChazarahRecord } from './utils/studySchedules';

const STORAGE_KEYS = {
  prefs: 'seder-mishnah-prefs-v1',
  favorites: 'seder-mishnah-favorites-v1',
  highlights: 'seder-mishnah-highlights-v1',
  memorialSets: 'seder-mishnah-memorials-v1',
  studied: 'seder-mishnah-studied-v1',
  notes: 'seder-mishnah-notes-v1',
  dailyGoal: 'seder-mishnah-daily-goal-v1',
  savedStories: 'seder-mishnah-saved-stories-v1',
  studyPlans: 'seder-mishnah-plans-v1',
  chazarah: 'seder-mishnah-chazarah-v1',
  activeTab: 'seder-mishnah-tab-v1',
};

const DEFAULT_PREFS: ReaderPreferences = {
  theme: 'light',
  pageTheme: 'parchment',
  accentColor: 'tekhelet',
  displayMode: 'bilingual',
  bilingualLayout: 'stacked',
  showCommentary: false,
  fontSizeStep: 0,
  hebrewFont: 'frank-ruhl',
  englishFont: 'source-serif',
  lineSpacing: 'comfortable',
  lastSlug: 'Mishnah_Berakhot',
  lastChapter: 1,
  lastMishnah: 1,
  focusMode: false,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    const saved = readStorage<string>(STORAGE_KEYS.activeTab, 'reader');
    if (
      saved === 'reader' ||
      saved === 'stories' ||
      saved === 'memorial' ||
      saved === 'favorites' ||
      saved === 'offline'
    ) {
      return saved;
    }
    return 'reader';
  });
  const [prefs, setPrefs] = useState<ReaderPreferences>(() => {
    const saved = readStorage<Partial<ReaderPreferences>>(STORAGE_KEYS.prefs, {});
    const merged: ReaderPreferences = {
      ...DEFAULT_PREFS,
      ...saved,
    };
    if (!saved.pageTheme) {
      merged.pageTheme = merged.theme === 'dark' ? 'night' : 'parchment';
    }
    return merged;
  });

  const [favorites, setFavorites] = useState<FavoriteItem[]>(() =>
    readStorage<FavoriteItem[]>(STORAGE_KEYS.favorites, [])
  );
  const [highlights, setHighlights] = useState<HighlightItem[]>(() =>
    readStorage<HighlightItem[]>(STORAGE_KEYS.highlights, [])
  );
  const [memorialSets, setMemorialSets] = useState<MemorialStudySet[]>(() =>
    readStorage<MemorialStudySet[]>(STORAGE_KEYS.memorialSets, [])
  );
  const [activeMemorialSet, setActiveMemorialSet] = useState<MemorialStudySet | null>(
    () => readStorage<MemorialStudySet[]>(STORAGE_KEYS.memorialSets, [])[0] ?? null
  );
  const [studiedList, setStudiedList] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.studied, [])
  );
  const [mishnahNotes, setMishnahNotes] = useState<Record<string, string>>(() =>
    readStorage<Record<string, string>>(STORAGE_KEYS.notes, {})
  );
  const [savedStoryList, setSavedStoryList] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.savedStories, [])
  );
  const [studyPlans, setStudyPlans] = useState<StudyPlan[]>(() =>
    readStorage<StudyPlan[]>(STORAGE_KEYS.studyPlans, [])
  );
  const [chazarahRecords, setChazarahRecords] = useState<Record<string, ChazarahRecord>>(() =>
    readStorage<Record<string, ChazarahRecord>>(STORAGE_KEYS.chazarah, {})
  );
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [requestedLibrarySubTab, setRequestedLibrarySubTab] = useState<{
    tab: LibrarySubTab;
    nonce: number;
  } | null>(null);
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const [searchModalState, setSearchModalState] = useState<{
    open: boolean;
    tab: SearchReferenceTab;
    query: string;
  }>({ open: false, tab: 'search', query: '' });
  const [dailyGoal, setDailyGoal] = useState<DailyGoalState>(() => ({
    ...DEFAULT_DAILY_GOAL,
    ...readStorage<Partial<DailyGoalState>>(STORAGE_KEYS.dailyGoal, {}),
  }));
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<number>(() => Date.now());
  const savePulseTimerRef = useRef<number | null>(null);
  const hasMountedRef = useRef(false);
  const [externalNameRequest, setExternalNameRequest] = useState<{
    englishName: string;
    hebrewName: string;
    nonce: number;
  } | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [tocSearchFocusNonce, setTocSearchFocusNonce] = useState(0);
  const [shortcutToast, setShortcutToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [chapterData, setChapterData] = useState<ChapterData | null>(null);
  const [loadingChapter, setLoadingChapter] = useState(true);
  const [chapterError, setChapterError] = useState<string | null>(null);
  const [cachedChapters, setCachedChapters] = useState<Set<string>>(() => new Set());
  const [exportingPdf, setExportingPdf] = useState(false);

  const showShortcutToast = useCallback((message: string) => {
    setShortcutToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setShortcutToast(null);
      toastTimerRef.current = null;
    }, 1700);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const favoriteIds = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);
  const studiedIds = useMemo(() => new Set(studiedList), [studiedList]);
  const savedStoryIds = useMemo(() => new Set(savedStoryList), [savedStoryList]);

  // Handle deep-links (?memorialName=..., ?slug=...&ch=...&m=..., ?story=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mName = params.get('memorialName');
    const hName = params.get('hebrewName');
    const slug = params.get('slug');
    const chParam = params.get('ch');
    const mParam = params.get('m');
    const storyParam = params.get('story');

    if (mName || hName) {
      setActiveTab('memorial');
      setExternalNameRequest({
        englishName: mName || hName || '',
        hebrewName: hName || '',
        nonce: Date.now(),
      });
      window.history.replaceState({}, '', window.location.pathname);
    } else if (storyParam) {
      setActiveStoryId(storyParam);
      setActiveTab('stories');
      window.history.replaceState({}, '', window.location.pathname);
    } else if (slug && TRACTATE_BY_SLUG[slug]) {
      const tractate = TRACTATE_BY_SLUG[slug];
      const parsedCh = Number(chParam || '1');
      const safeCh =
        Number.isFinite(parsedCh) && parsedCh >= 1 && parsedCh <= tractate.chapters
          ? Math.floor(parsedCh)
          : 1;
      const parsedM = Number(mParam || '1');
      const safeM = Number.isFinite(parsedM) && parsedM >= 1 ? Math.floor(parsedM) : 1;
      setPrefs((prev) => ({
        ...prev,
        lastSlug: slug,
        lastChapter: safeCh,
        lastMishnah: safeM,
      }));
      setActiveTab('reader');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  // Sync dynamic page theme, accent color, dark class, and reader font CSS variables on <html>
  useEffect(() => {
    applyReaderAppearance(prefs.pageTheme || 'parchment', prefs.accentColor || 'tekhelet');
    const root = document.documentElement;
    root.style.setProperty('--reader-hebrew-font', getHebrewFontFamily(prefs.hebrewFont));
    root.style.setProperty('--reader-english-font', getEnglishFontFamily(prefs.englishFont));
  }, [prefs.pageTheme, prefs.accentColor, prefs.hebrewFont, prefs.englishFont]);

  const markAutosaved = useCallback(() => {
    if (!hasMountedRef.current) return;
    setSaveState('saving');
    if (savePulseTimerRef.current !== null) {
      window.clearTimeout(savePulseTimerRef.current);
    }
    savePulseTimerRef.current = window.setTimeout(() => {
      setLastSavedAt(Date.now());
      setSaveState('saved');
      savePulseTimerRef.current = null;
    }, 260);
  }, []);

  useEffect(() => {
    hasMountedRef.current = true;
    return () => {
      if (savePulseTimerRef.current !== null) {
        window.clearTimeout(savePulseTimerRef.current);
      }
    };
  }, []);

  // Auto-save active tab, reading place, preferences, bookmarks, highlights, notes, memorial sets, and studied records
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.activeTab, JSON.stringify(activeTab));
    } catch {
      // Ignore
    }
  }, [activeTab]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(prefs));
      markAutosaved();
    } catch {
      // Ignore quota errors
    }
  }, [prefs, markAutosaved]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
      markAutosaved();
    } catch {
      // Ignore
    }
  }, [favorites, markAutosaved]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.highlights, JSON.stringify(highlights));
      markAutosaved();
    } catch {
      // Ignore
    }
  }, [highlights, markAutosaved]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.memorialSets, JSON.stringify(memorialSets));
      markAutosaved();
    } catch {
      // Ignore
    }
  }, [memorialSets, markAutosaved]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.studied, JSON.stringify(studiedList));
      markAutosaved();
    } catch {
      // Ignore
    }
  }, [studiedList, markAutosaved]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(mishnahNotes));
      markAutosaved();
    } catch {
      // Ignore
    }
  }, [mishnahNotes, markAutosaved]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.dailyGoal, JSON.stringify(dailyGoal));
      markAutosaved();
    } catch {
      // Ignore
    }
  }, [dailyGoal, markAutosaved]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.savedStories, JSON.stringify(savedStoryList));
      markAutosaved();
    } catch {
      // Ignore
    }
  }, [savedStoryList, markAutosaved]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.studyPlans, JSON.stringify(studyPlans));
      markAutosaved();
    } catch {
      // Ignore
    }
  }, [studyPlans, markAutosaved]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.chazarah, JSON.stringify(chazarahRecords));
      markAutosaved();
    } catch {
      // Ignore
    }
  }, [chazarahRecords, markAutosaved]);

  const refreshCacheIndex = useCallback(async () => {
    const keys = await getCachedChapterKeys();
    setCachedChapters(keys);
  }, []);

  useEffect(() => {
    refreshCacheIndex();
  }, [refreshCacheIndex]);

  const fetchActiveChapter = useCallback(
    async (slug: string, chapter: number) => {
      setLoadingChapter(true);
      setChapterError(null);
      try {
        const data = await loadChapter(slug, chapter);
        setChapterData(data);
        await refreshCacheIndex();
      } catch (err) {
        setChapterData(null);
        setChapterError(
          err instanceof Error
            ? err.message
            : 'Unable to load this chapter right now.'
        );
      } finally {
        setLoadingChapter(false);
      }
    },
    [refreshCacheIndex]
  );

  useEffect(() => {
    fetchActiveChapter(prefs.lastSlug, prefs.lastChapter);
  }, [prefs.lastSlug, prefs.lastChapter, fetchActiveChapter]);

  const handleUpdatePrefs = useCallback((patch: Partial<ReaderPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSelectChapter = useCallback(
    (slug: string, chapter: number, targetMishnah = 1) => {
      setPrefs((prev) => ({
        ...prev,
        lastSlug: slug,
        lastChapter: chapter,
        lastMishnah: targetMishnah,
      }));
      setActiveTab('reader');
    },
    []
  );

  const handleActiveMishnahChange = useCallback((mishnahNumber: number) => {
    setPrefs((prev) =>
      prev.lastMishnah === mishnahNumber ? prev : { ...prev, lastMishnah: mishnahNumber }
    );
  }, []);

  const handleToggleFavoriteFromReader = useCallback(
    (mishnah: MishnahItem) => {
      const id = `${prefs.lastSlug}.${prefs.lastChapter}.${mishnah.number}`;
      const tractate = TRACTATE_BY_SLUG[prefs.lastSlug];
      setFavorites((prev) => {
        if (prev.some((f) => f.id === id)) {
          return prev.filter((f) => f.id !== id);
        }
        return [
          {
            id,
            sefariaSlug: prefs.lastSlug,
            tractateName: tractate?.name ?? prefs.lastSlug,
            tractateHeName: tractate?.heName ?? '',
            chapter: prefs.lastChapter,
            mishnahNumber: mishnah.number,
            he: mishnah.he,
            en: mishnah.en,
            explanation: mishnah.explanation,
            savedAt: Date.now(),
          },
          ...prev,
        ];
      });
    },
    [prefs.lastSlug, prefs.lastChapter]
  );

  const handleToggleFavoriteItem = useCallback((item: Omit<FavoriteItem, 'savedAt'>) => {
    setFavorites((prev) => {
      if (prev.some((f) => f.id === item.id)) {
        return prev.filter((f) => f.id !== item.id);
      }
      return [{ ...item, savedAt: Date.now() }, ...prev];
    });
  }, []);

  const handleRemoveFavorite = useCallback((id: string) => {
    setFavorites((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const handleUpdateFavoriteNote = useCallback((id: string, note: string) => {
    setFavorites((prev) => prev.map((f) => (f.id === id ? { ...f, note } : f)));
  }, []);

  const handleAddHighlight = useCallback(
    (item: Omit<HighlightItem, 'id' | 'createdAt'>) => {
      const id = `hl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setHighlights((prev) => {
        // Avoid duplicate identical highlight quote on same Mishnah
        const filtered = prev.filter(
          (h) =>
            !(
              h.mishnahId === item.mishnahId &&
              h.language === item.language &&
              h.quote === item.quote
            )
        );
        return [{ ...item, id, createdAt: Date.now() }, ...filtered];
      });
    },
    []
  );

  const handleRemoveHighlight = useCallback((id: string) => {
    setHighlights((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const handleUpdateHighlightNote = useCallback((id: string, note: string) => {
    setHighlights((prev) => prev.map((h) => (h.id === id ? { ...h, note } : h)));
  }, []);

  const handleRecordStudiedForGoal = useCallback(
    (mishnahId: string, studied: boolean) => {
      setDailyGoal((prev) => recordMishnahStudyForToday(prev, mishnahId, studied));
    },
    []
  );

  const handleUpdateDailyGoalTarget = useCallback((targetPerDay: number) => {
    const safeTarget = Math.max(1, Math.min(50, Math.floor(targetPerDay)));
    setDailyGoal((prev) => ({ ...prev, targetPerDay: safeTarget }));
  }, []);

  const handleToggleStudied = useCallback((mishnahId: string) => {
    setStudiedList((prev) => {
      const already = prev.includes(mishnahId);
      setDailyGoal((g) => recordMishnahStudyForToday(g, mishnahId, !already));
      return already ? prev.filter((x) => x !== mishnahId) : [...prev, mishnahId];
    });
  }, []);

  const handleMarkChapterStudied = useCallback(
    (mishnahIds: string[]) => {
      if (mishnahIds.length === 0) return;
      setStudiedList((prev) => {
        const nextSet = new Set(prev);
        for (const id of mishnahIds) nextSet.add(id);
        return Array.from(nextSet);
      });
      setDailyGoal((prev) => {
        let next = prev;
        for (const id of mishnahIds) {
          next = recordMishnahStudyForToday(next, id, true);
        }
        return next;
      });
      showShortcutToast(
        `Marked ${mishnahIds.length} ${mishnahIds.length === 1 ? 'Mishnah' : 'Mishnayot'} studied`
      );
    },
    [showShortcutToast]
  );

  const handleUpdateMishnahNote = useCallback((mishnahId: string, note: string) => {
    setMishnahNotes((prev) => {
      if (!note.trim()) {
        if (!(mishnahId in prev)) return prev;
        const next = { ...prev };
        delete next[mishnahId];
        return next;
      }
      return { ...prev, [mishnahId]: note };
    });
  }, []);

  const handleSaveMemorialSet = useCallback((set: MemorialStudySet) => {
    setMemorialSets((prev) => {
      const idx = prev.findIndex((item) => item.id === set.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = set;
        return next;
      }
      return [set, ...prev];
    });
  }, []);

  const handleDeleteMemorialSet = useCallback((id: string) => {
    setMemorialSets((prev) => prev.filter((s) => s.id !== id));
    setActiveMemorialSet((curr) => (curr?.id === id ? null : curr));
  }, []);

  const handleOpenNameInMemorial = useCallback((englishName: string, hebrewName: string) => {
    setActiveTab('memorial');
    setExternalNameRequest({ englishName, hebrewName, nonce: Date.now() });
  }, []);

  const handleToggleSaveStory = useCallback((storyId: string) => {
    setSavedStoryList((prev) =>
      prev.includes(storyId) ? prev.filter((id) => id !== storyId) : [storyId, ...prev]
    );
  }, []);

  const handleOpenStoryFromReader = useCallback((storyId: string) => {
    setActiveStoryId(storyId);
    setActiveTab('stories');
  }, []);

  const handleOpenStudyHistory = useCallback(() => {
    setRequestedLibrarySubTab({ tab: 'history', nonce: Date.now() });
    setActiveTab('favorites');
  }, []);

  const handleOpenSearchModal = useCallback(
    (tab: SearchReferenceTab = 'search', query = '') => {
      setShortcutsModalOpen(false);
      setSearchModalState({ open: true, tab, query });
    },
    []
  );

  const handleCreateStudyPlan = useCallback((plan: Omit<StudyPlan, 'id' | 'createdAt'>) => {
    const id = `plan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setStudyPlans((prev) => [{ ...plan, id, createdAt: Date.now() }, ...prev]);
  }, []);

  const handleDeleteStudyPlan = useCallback((id: string) => {
    setStudyPlans((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const handleMarkChazarahReviewed = useCallback(
    (mishnahId: string) => {
      setChazarahRecords((prev) => advanceChazarahRecord(prev, mishnahId));
      showShortcutToast('Review logged — next Chazarah scheduled');
    },
    [showShortcutToast]
  );

  const handleImportBackup = useCallback(
    (data: {
      favorites?: FavoriteItem[];
      highlights?: HighlightItem[];
      memorialSets?: MemorialStudySet[];
      studiedIds?: string[];
      mishnahNotes?: Record<string, string>;
      dailyGoal?: DailyGoalState;
      studyPlans?: StudyPlan[];
      chazarahRecords?: Record<string, ChazarahRecord>;
    }) => {
      if (data.favorites) setFavorites(data.favorites);
      if (data.highlights) setHighlights(data.highlights);
      if (data.memorialSets) setMemorialSets(data.memorialSets);
      if (data.studiedIds) setStudiedList(data.studiedIds);
      if (data.mishnahNotes) setMishnahNotes(data.mishnahNotes);
      if (data.dailyGoal) setDailyGoal(data.dailyGoal);
      if (data.studyPlans) setStudyPlans(data.studyPlans);
      if (data.chazarahRecords) setChazarahRecords(data.chazarahRecords);
    },
    []
  );

  const handleHeaderDownloadPdf = async () => {
    setExportingPdf(true);
    try {
      if (activeTab === 'memorial' && activeMemorialSet && activeMemorialSet.selections.length > 0) {
        const relHe =
          activeMemorialSet.relation === 'ben'
            ? 'בן'
            : activeMemorialSet.relation === 'bat'
            ? 'בת'
            : '';
        const parentHe =
          relHe && activeMemorialSet.parentHebrewName
            ? ` ${relHe} ${activeMemorialSet.parentHebrewName}`
            : '';
        const relEn =
          activeMemorialSet.relation === 'ben'
            ? 'ben'
            : activeMemorialSet.relation === 'bat'
            ? 'bat'
            : '';
        const parentEn =
          relEn && activeMemorialSet.parentEnglishName
            ? ` ${relEn} ${activeMemorialSet.parentEnglishName}`
            : '';

        await exportMishnayotToPdf({
          filename: `Mishnayot-Memorial-${activeMemorialSet.englishName || 'Study'}`,
          titleEn: `In loving memory of ${activeMemorialSet.englishName}${parentEn}`,
          dedicationHe: `לעילוי נשמת ${activeMemorialSet.hebrewName}${parentHe} ז״ל`,
          dedicationEn: `In loving memory of ${activeMemorialSet.englishName}${parentEn}`,
          entries: activeMemorialSet.selections.map((s) => ({
            letterLabel: `${s.displayLetter} (${HEBREW_LETTER_NAMES[s.displayLetter] || s.letter})${
              s.isNeshamahSlot ? ' · Neshamah' : ''
            }`,
            headingEn: `${s.tractateName} ${s.chapter}:${s.mishnahNumber}`,
            headingHe: `${s.tractateHeName} ${numberToHebrew(s.chapter)}:${numberToHebrew(
              s.mishnahNumber
            )}`,
            he: s.he,
            en: s.en,
            explanation: s.explanation,
          })),
          includeHebrew: true,
          includeEnglish: true,
          includeCommentary: prefs.showCommentary,
        });
        return;
      }

      if (activeTab === 'favorites' && favorites.length > 0) {
        await exportMishnayotToPdf({
          filename: 'Seder-Mishnah-Bookmarks',
          titleEn: 'Bookmarked Mishnayot Collection',
          titleHe: 'משניות שמורות',
          subtitleEn: `${favorites.length} Bookmarked Mishnayot`,
          entries: favorites.map((f) => ({
            headingEn: `${f.tractateName} ${f.chapter}:${f.mishnahNumber}`,
            headingHe: `${f.tractateHeName} ${numberToHebrew(f.chapter)}:${numberToHebrew(
              f.mishnahNumber
            )}`,
            he: f.he,
            en: f.en,
            explanation: f.explanation,
          })),
          includeHebrew: true,
          includeEnglish: true,
          includeCommentary: true,
        });
        return;
      }

      if (chapterData && chapterData.mishnayot.length > 0) {
        const tractate = TRACTATE_BY_SLUG[chapterData.sefariaSlug];
        await exportMishnayotToPdf({
          filename: `${tractate?.name || chapterData.sefariaSlug}-Chapter-${chapterData.chapter}`,
          titleEn: `${tractate?.name || chapterData.enRef} · Chapter ${chapterData.chapter}`,
          titleHe: `${tractate?.heName || ''} פרק ${numberToHebrew(chapterData.chapter)}`,
          subtitleEn: `${chapterData.mishnayot.length} Mishnayot`,
          entries: chapterData.mishnayot.map((m) => ({
            headingEn: `Mishnah ${m.number}`,
            headingHe: `משנה ${numberToHebrew(m.number)}`,
            he: m.he,
            en: m.en,
            explanation: m.explanation,
          })),
          includeHebrew: prefs.displayMode !== 'english',
          includeEnglish: prefs.displayMode !== 'hebrew',
          includeCommentary: prefs.showCommentary,
          hebrewFontFamily: getHebrewFontFamily(prefs.hebrewFont),
          englishFontFamily: getEnglishFontFamily(prefs.englishFont),
        });
      }
    } finally {
      setExportingPdf(false);
    }
  };

  const navItems: Array<{
    id: AppTab;
    label: string;
    mobileLabel: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'reader', label: 'Reader', mobileLabel: 'Reader', icon: BookOpen },
    { id: 'stories', label: 'Stories', mobileLabel: 'Stories', icon: ScrollText },
    { id: 'memorial', label: 'Memorial', mobileLabel: 'Memorial', icon: Flame },
    { id: 'favorites', label: 'Favorites', mobileLabel: 'Saved', icon: Bookmark },
    { id: 'offline', label: 'Offline', mobileLabel: 'Offline', icon: HardDrive },
  ];

  const canExportPdf =
    (activeTab === 'reader' && !!chapterData) ||
    (activeTab === 'stories' && !!chapterData) ||
    (activeTab === 'memorial' && (activeMemorialSet?.selections.length ?? 0) > 0) ||
    (activeTab === 'favorites' && favorites.length > 0) ||
    (activeTab === 'offline' && !!chapterData);

  const pdfHandlerRef = useRef(handleHeaderDownloadPdf);
  pdfHandlerRef.current = handleHeaderDownloadPdf;

  // Global keyboard shortcuts
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const key = e.key;
      const lower = key.toLowerCase();

      // Cmd/Ctrl + K: Open Full-Text, Tanna, Glossary & Shiurim Search Modal
      if ((e.metaKey || e.ctrlKey) && !e.altKey && lower === 'k') {
        e.preventDefault();
        setShortcutsModalOpen(false);
        setSearchModalState((prev) =>
          prev.open
            ? { ...prev, open: false }
            : { open: true, tab: 'search', query: '' }
        );
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isEditableTarget(e.target)) return;

      // Toggle shortcuts help modal with '?'
      if (key === '?') {
        e.preventDefault();
        setShortcutsModalOpen((open) => !open);
        return;
      }

      if (key === 'Escape') {
        if (feedbackModalOpen) {
          e.preventDefault();
          setFeedbackModalOpen(false);
          return;
        }
        if (searchModalState.open) {
          e.preventDefault();
          setSearchModalState((prev) => ({ ...prev, open: false }));
          return;
        }
        if (shortcutsModalOpen) {
          e.preventDefault();
          setShortcutsModalOpen(false);
          return;
        }
        if (mobileTocOpen) {
          e.preventDefault();
          setMobileTocOpen(false);
          return;
        }
        if (activeTab === 'reader' && prefs.focusMode) {
          e.preventDefault();
          handleUpdatePrefs({ focusMode: false });
          showShortcutToast('Exited Focus Mode');
          return;
        }
        return;
      }

      // Pause other shortcuts while feedback, search, shortcuts, or share modal is open
      if (feedbackModalOpen || searchModalState.open || shortcutsModalOpen || sharePayload) return;

      // Tab switching: 1-5
      if (key === '1') {
        e.preventDefault();
        setActiveTab('reader');
        return;
      }
      if (key === '2') {
        e.preventDefault();
        setActiveTab('stories');
        return;
      }
      if (key === '3') {
        e.preventDefault();
        setActiveTab('memorial');
        return;
      }
      if (key === '4') {
        e.preventDefault();
        setActiveTab('favorites');
        return;
      }
      if (key === '5') {
        e.preventDefault();
        setActiveTab('offline');
        return;
      }

      // '/' focuses TOC search
      if (key === '/') {
        e.preventDefault();
        setActiveTab('reader');
        if (prefs.focusMode) {
          handleUpdatePrefs({ focusMode: false });
        }
        if (window.innerWidth < 1024) {
          setMobileTocOpen(true);
        } else {
          setSidebarOpen(true);
        }
        setTocSearchFocusNonce((n) => n + 1);
        return;
      }

      // Toggle TOC sidebar
      if (lower === 't') {
        e.preventDefault();
        if (activeTab !== 'reader') {
          setActiveTab('reader');
          setSidebarOpen(true);
          return;
        }
        if (prefs.focusMode) {
          handleUpdatePrefs({ focusMode: false });
          setSidebarOpen(true);
          showShortcutToast('Table of Contents shown');
          return;
        }
        if (window.innerWidth < 1024) {
          setMobileTocOpen((v) => !v);
        } else {
          setSidebarOpen((v) => {
            showShortcutToast(v ? 'Table of Contents hidden' : 'Table of Contents shown');
            return !v;
          });
        }
        return;
      }

      // Toggle dark / light theme
      if (lower === 'd') {
        e.preventDefault();
        const nextDark = prefs.theme !== 'dark';
        handleUpdatePrefs({
          theme: nextDark ? 'dark' : 'light',
          pageTheme: nextDark ? 'night' : 'parchment',
        });
        showShortcutToast(nextDark ? 'Night Theme' : 'Parchment Theme');
        return;
      }

      // Toggle focus mode
      if (lower === 'f') {
        e.preventDefault();
        if (activeTab !== 'reader') {
          setActiveTab('reader');
          handleUpdatePrefs({ focusMode: true });
          showShortcutToast('Focus Mode on');
        } else {
          const nextFocus = !prefs.focusMode;
          handleUpdatePrefs({ focusMode: nextFocus });
          showShortcutToast(nextFocus ? 'Focus Mode on' : 'Focus Mode off');
        }
        return;
      }

      // Toggle commentary globally
      if (lower === 'c') {
        e.preventDefault();
        const nextShow = !prefs.showCommentary;
        handleUpdatePrefs({ showCommentary: nextShow });
        showShortcutToast(nextShow ? 'Commentary shown' : 'Commentary hidden');
        return;
      }

      // Cycle display language mode
      if (lower === 'l') {
        e.preventDefault();
        const order: Array<ReaderPreferences['displayMode']> = [
          'bilingual',
          'hebrew',
          'english',
        ];
        const nextMode = order[(order.indexOf(prefs.displayMode) + 1) % order.length];
        handleUpdatePrefs({ displayMode: nextMode });
        const label =
          nextMode === 'bilingual'
            ? 'Bilingual view'
            : nextMode === 'hebrew'
            ? 'Hebrew only'
            : 'English only';
        showShortcutToast(label);
        return;
      }

      // Adjust font size
      if (key === '+' || key === '=') {
        e.preventDefault();
        if (prefs.fontSizeStep < 3) {
          handleUpdatePrefs({ fontSizeStep: prefs.fontSizeStep + 1 });
          showShortcutToast('Text size increased');
        }
        return;
      }
      if (key === '-' || key === '_') {
        e.preventDefault();
        if (prefs.fontSizeStep > -2) {
          handleUpdatePrefs({ fontSizeStep: prefs.fontSizeStep - 1 });
          showShortcutToast('Text size decreased');
        }
        return;
      }

      // Download PDF
      if (lower === 'p') {
        if (canExportPdf && !exportingPdf) {
          e.preventDefault();
          showShortcutToast('Preparing PDF...');
          void pdfHandlerRef.current();
        }
        return;
      }

      // Chapter navigation in Reader: [ / ArrowLeft and ] / ArrowRight (flows across tractates)
      if (activeTab === 'reader') {
        const hasSelection = Boolean(window.getSelection()?.toString().trim());
        if (key === '[' || (key === 'ArrowLeft' && !hasSelection)) {
          const prevRef = getAdjacentChapter(prefs.lastSlug, prefs.lastChapter, 'prev');
          if (prevRef) {
            e.preventDefault();
            handleSelectChapter(prevRef.slug, prevRef.chapter, 1);
            showShortcutToast(`${prevRef.tractateName} · Chapter ${prevRef.chapter}`);
          }
          return;
        }
        if (key === ']' || (key === 'ArrowRight' && !hasSelection)) {
          const nextRef = getAdjacentChapter(prefs.lastSlug, prefs.lastChapter, 'next');
          if (nextRef) {
            e.preventDefault();
            handleSelectChapter(nextRef.slug, nextRef.chapter, 1);
            showShortcutToast(`${nextRef.tractateName} · Chapter ${nextRef.chapter}`);
          }
          return;
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [
    activeTab,
    prefs.focusMode,
    prefs.theme,
    prefs.showCommentary,
    prefs.displayMode,
    prefs.fontSizeStep,
    prefs.lastSlug,
    prefs.lastChapter,
    feedbackModalOpen,
    searchModalState.open,
    shortcutsModalOpen,
    sharePayload,
    mobileTocOpen,
    canExportPdf,
    exportingPdf,
    handleUpdatePrefs,
    handleSelectChapter,
    showShortcutToast,
  ]);

  const isFocusHidden = activeTab === 'reader' && prefs.focusMode;

  return (
    <div className="min-h-[100dvh] h-[100dvh] flex flex-col bg-app-canvas text-app-ink overflow-hidden">
      {/* Strict 3-Zone Top Bar (Hidden on mobile Reader so only 1 sticky header + bottom nav remain within 15% cap) */}
      {!isFocusHidden && (
        <header
          className={`no-print shrink-0 items-center justify-between gap-4 md:gap-8 px-4 sm:px-8 pt-[env(safe-area-inset-top)] md:pt-0 min-h-12 md:h-15 bg-app-canvas border-b border-app-hairline ${
            activeTab === 'reader' ? 'hidden md:flex' : 'flex'
          }`}
        >
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('reader')}
            className="min-h-[44px] md:min-h-0 inline-flex items-center font-editorial text-lg md:text-xl font-semibold tracking-tight text-app-ink whitespace-nowrap shrink-0 cursor-pointer"
          >
            Seder Mishnah
          </button>

          {/* Zone 2: Desktop 5 clean single-line text navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item, idx) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  title={`${item.label} (${idx + 1})`}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? 'border-app-accent text-app-ink'
                      : 'border-transparent text-stone-500 dark:text-stone-400 hover:text-app-ink'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Feedback + Primary PDF Action */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setFeedbackModalOpen(true)}
              title="Send feedback to ishapcha770@gmail.com"
              className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md text-stone-600 dark:text-stone-400 hover:text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Feedback</span>
            </button>

            <button
              type="button"
              disabled={!canExportPdf || exportingPdf}
              onClick={handleHeaderDownloadPdf}
              title="Download PDF (P)"
              className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-medium rounded-md bg-app-accent disabled:opacity-40 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {exportingPdf ? 'Exporting...' : 'Download PDF'}
              </span>
              <span className="sm:hidden">{exportingPdf ? '...' : 'PDF'}</span>
            </button>
          </div>
        </header>
      )}

      {/* Main Content Workspace */}
      <main className="flex-1 flex min-h-0 overflow-hidden relative">
        {activeTab === 'reader' && (
          <>
            {/* Desktop Collapsible TOC Sidebar */}
            {!prefs.focusMode && sidebarOpen && (
              <div className="no-print hidden lg:block w-72 xl:w-80 shrink-0 h-full overflow-hidden">
                <TocSidebar
                  currentSlug={prefs.lastSlug}
                  currentChapter={prefs.lastChapter}
                  cachedChapters={cachedChapters}
                  studiedIds={studiedIds}
                  focusSearchNonce={tocSearchFocusNonce}
                  onSelectChapter={handleSelectChapter}
                  onOpenSearchModal={() => handleOpenSearchModal('search')}
                />
              </div>
            )}

            {/* Mobile TOC Slide-Over Drawer */}
            {!prefs.focusMode && mobileTocOpen && (
              <div className="no-print lg:hidden fixed inset-0 z-50 flex">
                <div className="w-80 max-w-[88vw] h-full shadow-2xl">
                  <TocSidebar
                    currentSlug={prefs.lastSlug}
                    currentChapter={prefs.lastChapter}
                    cachedChapters={cachedChapters}
                    studiedIds={studiedIds}
                    focusSearchNonce={tocSearchFocusNonce}
                    onSelectChapter={handleSelectChapter}
                    onOpenSearchModal={() => handleOpenSearchModal('search')}
                    onCloseMobile={() => setMobileTocOpen(false)}
                  />
                </div>
                <div
                  className="flex-1 bg-black/45 backdrop-blur-[1px]"
                  onClick={() => setMobileTocOpen(false)}
                  aria-hidden="true"
                />
              </div>
            )}

            <MishnahReader
              chapterData={chapterData}
              loading={loadingChapter}
              error={chapterError}
              currentSlug={prefs.lastSlug}
              currentChapter={prefs.lastChapter}
              prefs={prefs}
              sidebarOpen={sidebarOpen}
              favoriteIds={favoriteIds}
              studiedIds={studiedIds}
              highlights={highlights}
              mishnahNotes={mishnahNotes}
              dailyGoal={dailyGoal}
              saveState={saveState}
              lastSavedAt={lastSavedAt}
              shortcutsModalOpen={shortcutsModalOpen || searchModalState.open || feedbackModalOpen}
              onUpdatePrefs={handleUpdatePrefs}
              onUpdateDailyGoalTarget={handleUpdateDailyGoalTarget}
              onToggleSidebar={() => {
                if (window.innerWidth < 1024) {
                  setMobileTocOpen((v) => !v);
                } else {
                  setSidebarOpen((v) => !v);
                }
              }}
              onNavigateChapter={handleSelectChapter}
              onActiveMishnahChange={handleActiveMishnahChange}
              onToggleFavorite={handleToggleFavoriteFromReader}
              onToggleStudied={handleToggleStudied}
              onMarkChapterStudied={handleMarkChapterStudied}
              onUpdateMishnahNote={handleUpdateMishnahNote}
              onAddHighlight={handleAddHighlight}
              onRemoveHighlight={handleRemoveHighlight}
              onShare={setSharePayload}
              onOpenStory={handleOpenStoryFromReader}
              onRetry={() => fetchActiveChapter(prefs.lastSlug, prefs.lastChapter)}
              onOpenOfflineTab={() => setActiveTab('offline')}
              onOpenShortcuts={() => setShortcutsModalOpen(true)}
              onShortcutFeedback={showShortcutToast}
              onOpenStudyHistory={handleOpenStudyHistory}
              onOpenSearchModal={handleOpenSearchModal}
              onOpenFeedback={() => setFeedbackModalOpen(true)}
              exportingPdf={exportingPdf}
              onDownloadPdf={handleHeaderDownloadPdf}
            />
          </>
        )}

        {activeTab === 'stories' && (
          <StoriesView
            savedStoryIds={savedStoryIds}
            highlightedStoryId={activeStoryId}
            currentSlug={prefs.lastSlug}
            currentChapter={prefs.lastChapter}
            onToggleSaveStory={handleToggleSaveStory}
            onOpenMishnahInReader={handleSelectChapter}
            onShare={setSharePayload}
          />
        )}

        {activeTab === 'memorial' && (
          <MemorialView
            prefs={prefs}
            favoriteIds={favoriteIds}
            activeSet={activeMemorialSet}
            externalNameRequest={externalNameRequest}
            onActiveSetChange={setActiveMemorialSet}
            onSaveStudySet={handleSaveMemorialSet}
            onToggleFavoriteItem={handleToggleFavoriteItem}
            onOpenInReader={handleSelectChapter}
            onRecordStudiedForGoal={handleRecordStudiedForGoal}
            onShare={setSharePayload}
          />
        )}

        {activeTab === 'favorites' && (
          <FavoritesView
            favorites={favorites}
            highlights={highlights}
            memorialSets={memorialSets}
            studiedIds={studiedIds}
            dailyGoal={dailyGoal}
            studyPlans={studyPlans}
            chazarahRecords={chazarahRecords}
            requestedSubTab={requestedLibrarySubTab}
            onUpdateDailyGoalTarget={handleUpdateDailyGoalTarget}
            onRemoveFavorite={handleRemoveFavorite}
            onUpdateFavoriteNote={handleUpdateFavoriteNote}
            onRemoveHighlight={handleRemoveHighlight}
            onUpdateHighlightNote={handleUpdateHighlightNote}
            onOpenInReader={handleSelectChapter}
            onGoToReader={() => setActiveTab('reader')}
            onOpenMemorialSet={(set) => {
              setActiveMemorialSet(set);
              setActiveTab('memorial');
            }}
            onDeleteMemorialSet={handleDeleteMemorialSet}
            onCreateStudyPlan={handleCreateStudyPlan}
            onDeleteStudyPlan={handleDeleteStudyPlan}
            onMarkChazarahReviewed={handleMarkChazarahReviewed}
          />
        )}

        {activeTab === 'offline' && (
          <OfflineManagerView
            cachedChapters={cachedChapters}
            onRefreshCacheIndex={refreshCacheIndex}
            favorites={favorites}
            highlights={highlights}
            favoriteIds={favoriteIds}
            memorialSets={memorialSets}
            studiedIds={studiedIds}
            mishnahNotes={mishnahNotes}
            dailyGoal={dailyGoal}
            studyPlans={studyPlans}
            chazarahRecords={chazarahRecords}
            onToggleFavoriteItem={handleToggleFavoriteItem}
            onOpenNameInMemorial={handleOpenNameInMemorial}
            onImportBackup={handleImportBackup}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (Thumb-Zone, < 15% Aggregate Sticky Height) */}
      {!isFocusHidden && (
        <nav
          aria-label="Mobile bottom navigation"
          className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 bg-app-canvas/95 backdrop-blur-md border-t border-app-hairline pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-5 h-14">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={`mobile-${item.id}`}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative min-h-[44px] flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer ${
                    isActive
                      ? 'text-app-accent font-semibold'
                      : 'text-stone-500 dark:text-stone-400'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full"
                      style={{ backgroundColor: 'var(--app-accent)' }}
                    />
                  )}
                  <Icon className="w-5 h-5" />
                  <span className="text-[11px] leading-none">{item.mobileLabel}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <SearchReferenceModal
        open={searchModalState.open}
        initialTab={searchModalState.tab}
        initialQuery={searchModalState.query}
        currentSlug={prefs.lastSlug}
        currentChapter={prefs.lastChapter}
        onClose={() => setSearchModalState((prev) => ({ ...prev, open: false }))}
        onOpenMishnah={handleSelectChapter}
      />

      <FeedbackModal
        open={feedbackModalOpen}
        currentSlug={prefs.lastSlug}
        currentChapter={prefs.lastChapter}
        currentMishnah={prefs.lastMishnah}
        onClose={() => setFeedbackModalOpen(false)}
      />

      <KeyboardShortcutsModal
        open={shortcutsModalOpen}
        onClose={() => setShortcutsModalOpen(false)}
      />

      <ShareModal
        payload={sharePayload}
        prefs={prefs}
        onClose={() => setSharePayload(null)}
      />

      {shortcutToast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-5 right-4 sm:right-5 z-40 px-3.5 py-2 rounded-md bg-[#1C1917] dark:bg-[#EFECE6] text-[#FBF9F5] dark:text-[#141210] text-xs font-medium shadow-lg pointer-events-none"
        >
          {shortcutToast}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
