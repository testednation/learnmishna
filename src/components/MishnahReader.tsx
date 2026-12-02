import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Copy,
  FileText,
  Highlighter,
  Keyboard,
  Maximize2,
  Minimize2,
  Moon,
  PanelLeft,
  Printer,
  RefreshCw,
  Rows2,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import {
  getAdjacentChapter,
  ORDER_BY_ID,
  TRACTATE_BY_SLUG,
} from '../services/offlineStore';
import type {
  BilingualLayout,
  ChapterData,
  DailyGoalState,
  DisplayMode,
  HighlightColor,
  HighlightItem,
  MishnahItem,
  ReaderPreferences,
} from '../types/mishnah';
import { numberToHebrew } from '../utils/hebrewUtils';
import { isEditableTarget } from '../utils/keyboard';
import {
  ENGLISH_FONT_OPTIONS,
  getLineSpacingClasses,
  HEBREW_FONT_OPTIONS,
  LINE_SPACING_OPTIONS,
} from '../utils/readerFonts';
import { DailyGoalControl } from './DailyGoalControl';
import { HIGHLIGHT_SWATCHES, HighlightedText } from './HighlightedText';

interface MishnahReaderProps {
  chapterData: ChapterData | null;
  loading: boolean;
  error: string | null;
  currentSlug: string;
  currentChapter: number;
  prefs: ReaderPreferences;
  sidebarOpen: boolean;
  favoriteIds: Set<string>;
  studiedIds: Set<string>;
  highlights: HighlightItem[];
  mishnahNotes: Record<string, string>;
  dailyGoal: DailyGoalState;
  saveState: 'saved' | 'saving';
  lastSavedAt: number;
  shortcutsModalOpen?: boolean;
  onUpdatePrefs: (patch: Partial<ReaderPreferences>) => void;
  onUpdateDailyGoalTarget: (targetPerDay: number) => void;
  onToggleSidebar: () => void;
  onNavigateChapter: (slug: string, chapter: number, targetMishnah?: number) => void;
  onActiveMishnahChange: (mishnahNumber: number) => void;
  onToggleFavorite: (mishnah: MishnahItem) => void;
  onToggleStudied: (mishnahId: string) => void;
  onMarkChapterStudied: (mishnahIds: string[]) => void;
  onUpdateMishnahNote: (mishnahId: string, note: string) => void;
  onAddHighlight: (item: Omit<HighlightItem, 'id' | 'createdAt'>) => void;
  onRemoveHighlight: (id: string) => void;
  onRetry: () => void;
  onOpenOfflineTab: () => void;
  onOpenShortcuts: () => void;
  onShortcutFeedback?: (message: string) => void;
}

const HEBREW_SIZES = [
  'text-lg',
  'text-xl',
  'text-[23px]',
  'text-[26px]',
  'text-[29px]',
  'text-[32px]',
];

const ENGLISH_SIZES = [
  'text-sm',
  'text-[15px]',
  'text-[17px]',
  'text-[18.5px]',
  'text-[20px]',
  'text-[22px]',
];

interface SelectionMenuState {
  quote: string;
  mishnahNumber: number;
  language: 'he' | 'en';
  top: number;
  left: number;
}

function formatSavedTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const MishnahReader: React.FC<MishnahReaderProps> = ({
  chapterData,
  loading,
  error,
  currentSlug,
  currentChapter,
  prefs,
  sidebarOpen,
  favoriteIds,
  studiedIds,
  highlights,
  mishnahNotes,
  dailyGoal,
  saveState,
  lastSavedAt,
  shortcutsModalOpen = false,
  onUpdatePrefs,
  onUpdateDailyGoalTarget,
  onToggleSidebar,
  onNavigateChapter,
  onActiveMishnahChange,
  onToggleFavorite,
  onToggleStudied,
  onMarkChapterStudied,
  onUpdateMishnahNote,
  onAddHighlight,
  onRemoveHighlight,
  onRetry,
  onOpenOfflineTab,
  onOpenShortcuts,
  onShortcutFeedback,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedCommentary, setExpandedCommentary] = useState<Record<number, boolean>>({});
  const [openNoteEditors, setOpenNoteEditors] = useState<Record<string, boolean>>({});
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);
  const [displayMenuOpen, setDisplayMenuOpen] = useState(false);
  const [selectionMenu, setSelectionMenu] = useState<SelectionMenuState | null>(null);
  const [activeHighlightToast, setActiveHighlightToast] = useState<string | null>(null);
  const [focusedMishnahNumber, setFocusedMishnahNumber] = useState<number | null>(null);
  const [visibleMishnahNumber, setVisibleMishnahNumber] = useState<number>(
    prefs.lastMishnah || 1
  );
  const [scrollProgress, setScrollProgress] = useState<number>(0);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const restoredChapterKeyRef = useRef<string | null>(null);
  const savePlaceTimerRef = useRef<number | null>(null);

  const tractate = TRACTATE_BY_SLUG[currentSlug];
  const order = tractate ? ORDER_BY_ID[tractate.orderId] : undefined;

  const prevChapterRef = useMemo(
    () => getAdjacentChapter(currentSlug, currentChapter, 'prev'),
    [currentSlug, currentChapter]
  );
  const nextChapterRef = useMemo(
    () => getAdjacentChapter(currentSlug, currentChapter, 'next'),
    [currentSlug, currentChapter]
  );

  const sizeIdx = Math.max(0, Math.min(HEBREW_SIZES.length - 1, prefs.fontSizeStep + 2));
  const spacing = getLineSpacingClasses(prefs.lineSpacing);
  const heSizeClass = `${HEBREW_SIZES[sizeIdx]} ${spacing.heLeading}`;
  const enSizeClass = `${ENGLISH_SIZES[sizeIdx]} ${spacing.enLeading}`;

  const isSideBySide =
    prefs.displayMode === 'bilingual' && prefs.bilingualLayout === 'side-by-side';

  const chapterStudiedStats = useMemo(() => {
    const list = chapterData?.mishnayot ?? [];
    if (list.length === 0) return { studied: 0, total: 0, percent: 0, unstudiedIds: [] as string[] };
    const unstudiedIds: string[] = [];
    let studied = 0;
    for (const m of list) {
      const mId = `${currentSlug}.${currentChapter}.${m.number}`;
      if (studiedIds.has(mId)) studied++;
      else unstudiedIds.push(mId);
    }
    return {
      studied,
      total: list.length,
      percent: Math.round((studied / list.length) * 100),
      unstudiedIds,
    };
  }, [chapterData, currentSlug, currentChapter, studiedIds]);

  // Clear transient UI states on chapter change
  useEffect(() => {
    setSelectionMenu(null);
    setFocusedMishnahNumber(null);
    setExpandedCommentary({});
    setOpenNoteEditors({});
    setScrollProgress(0);
  }, [currentSlug, currentChapter]);

  // Restore saved reading place (exact Mishnah) once chapter finishes loading
  useEffect(() => {
    if (loading || !chapterData || chapterData.mishnayot.length === 0) return;
    const key = `${chapterData.sefariaSlug}.${chapterData.chapter}`;
    if (restoredChapterKeyRef.current === key) return;
    restoredChapterKeyRef.current = key;

    const target = prefs.lastMishnah || 1;
    const exists = chapterData.mishnayot.some((m) => m.number === target);

    if (target > 1 && exists) {
      setVisibleMishnahNumber(target);
      requestAnimationFrame(() => {
        const el = document.getElementById(`mishnah-${target}`);
        if (el) {
          el.scrollIntoView({ behavior: 'auto', block: 'start' });
        }
      });
    } else {
      setVisibleMishnahNumber(chapterData.mishnayot[0].number);
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [loading, chapterData, prefs.lastMishnah]);

  // Track currently visible Mishnah via IntersectionObserver & autosave reading place
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || loading || !chapterData || chapterData.mishnayot.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        // Pick the intersecting section closest to the top of the reading viewport
        let bestNum: number | null = null;
        let bestTop = Number.POSITIVE_INFINITY;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const attr = entry.target.getAttribute('data-mishnah-num');
          if (!attr) continue;
          const num = Number(attr);
          const dist = Math.abs(entry.boundingClientRect.top - 120);
          if (dist < bestTop) {
            bestTop = dist;
            bestNum = num;
          }
        }
        if (bestNum !== null) {
          setVisibleMishnahNumber(bestNum);
          if (savePlaceTimerRef.current !== null) {
            window.clearTimeout(savePlaceTimerRef.current);
          }
          const captured = bestNum;
          savePlaceTimerRef.current = window.setTimeout(() => {
            onActiveMishnahChange(captured);
          }, 420);
        }
      },
      {
        root: container,
        rootMargin: '-12% 0px -65% 0px',
        threshold: [0, 0.15, 0.4],
      }
    );

    const sections = container.querySelectorAll<HTMLElement>('[data-mishnah-num]');
    sections.forEach((sec) => observer.observe(sec));

    return () => {
      observer.disconnect();
      if (savePlaceTimerRef.current !== null) {
        window.clearTimeout(savePlaceTimerRef.current);
      }
    };
  }, [loading, chapterData, onActiveMishnahChange]);

  const handleContainerScroll = () => {
    if (selectionMenu) setSelectionMenu(null);
    const el = scrollContainerRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) {
      setScrollProgress(0);
      return;
    }
    const pct = Math.min(100, Math.max(0, (el.scrollTop / maxScroll) * 100));
    setScrollProgress(pct);
  };

  const jumpToMishnah = (num: number) => {
    setVisibleMishnahNumber(num);
    setFocusedMishnahNumber(num);
    onActiveMishnahChange(num);
    const el = document.getElementById(`mishnah-${num}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopy = async (m: MishnahItem) => {
    const ref = `${tractate?.name ?? currentSlug} ${currentChapter}:${m.number}`;
    const text = `${ref}\n${m.he}\n\n${m.en}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(`${currentSlug}.${currentChapter}.${m.number}`);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleTextSelection = (mishnahNumber: number, language: 'he' | 'en') => {
    setTimeout(() => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        setSelectionMenu(null);
        return;
      }
      const quote = sel.toString().trim();
      if (quote.length < 2 || quote.length > 500) {
        setSelectionMenu(null);
        return;
      }
      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;

      const top = Math.max(64, rect.top - 52);
      const left = Math.max(16, Math.min(window.innerWidth - 220, rect.left + rect.width / 2 - 96));
      setSelectionMenu({ quote, mishnahNumber, language, top, left });
    }, 10);
  };

  const applySelectionHighlight = (color: HighlightColor) => {
    if (!selectionMenu) return;
    const mId = `${currentSlug}.${currentChapter}.${selectionMenu.mishnahNumber}`;
    onAddHighlight({
      mishnahId: mId,
      sefariaSlug: currentSlug,
      tractateName: tractate?.name ?? currentSlug,
      tractateHeName: tractate?.heName ?? '',
      chapter: currentChapter,
      mishnahNumber: selectionMenu.mishnahNumber,
      language: selectionMenu.language,
      quote: selectionMenu.quote,
      color,
    });
    window.getSelection()?.removeAllRanges();
    setSelectionMenu(null);
    setActiveHighlightToast('Passage highlighted');
    setTimeout(() => setActiveHighlightToast(null), 1600);
  };

  const handleToggleFullMishnahHighlight = (m: MishnahItem) => {
    const mId = `${currentSlug}.${currentChapter}.${m.number}`;
    const existingFull = highlights.find((h) => h.mishnahId === mId && h.language === 'full');
    if (existingFull) {
      onRemoveHighlight(existingFull.id);
      return;
    }
    const snippet = (prefs.displayMode === 'hebrew' ? m.he : m.en || m.he).slice(0, 180);
    onAddHighlight({
      mishnahId: mId,
      sefariaSlug: currentSlug,
      tractateName: tractate?.name ?? currentSlug,
      tractateHeName: tractate?.heName ?? '',
      chapter: currentChapter,
      mishnahNumber: m.number,
      language: 'full',
      quote: snippet,
      color: 'amber',
    });
  };

  // Reader-local keyboard navigation (J/K Mishnah stepper, S studied, B bookmark, H highlight, E commentary, Esc)
  useEffect(() => {
    if (shortcutsModalOpen) return;

    const scrollToMishnah = (num: number) => {
      requestAnimationFrame(() => {
        const el = document.getElementById(`mishnah-${num}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isEditableTarget(e.target)) return;

      if (e.key === 'Escape') {
        if (selectionMenu) {
          e.preventDefault();
          e.stopPropagation();
          setSelectionMenu(null);
          return;
        }
        if (displayMenuOpen) {
          e.preventDefault();
          e.stopPropagation();
          setDisplayMenuOpen(false);
          return;
        }
        if (mobileSettingsOpen) {
          e.preventDefault();
          e.stopPropagation();
          setMobileSettingsOpen(false);
          return;
        }
        if (focusedMishnahNumber !== null) {
          e.preventDefault();
          e.stopPropagation();
          setFocusedMishnahNumber(null);
          return;
        }
        return;
      }

      const mishnayot = chapterData?.mishnayot;
      if (!mishnayot || mishnayot.length === 0) return;

      const key = e.key.toLowerCase();

      if (key === 'j' || key === 'k') {
        e.preventDefault();
        const currentIdx =
          focusedMishnahNumber === null
            ? -1
            : mishnayot.findIndex((m) => m.number === focusedMishnahNumber);

        let nextIdx: number;
        if (key === 'j') {
          nextIdx = currentIdx < 0 ? 0 : Math.min(mishnayot.length - 1, currentIdx + 1);
        } else {
          nextIdx = currentIdx <= 0 ? 0 : currentIdx - 1;
        }
        const targetNum = mishnayot[nextIdx].number;
        setFocusedMishnahNumber(targetNum);
        setVisibleMishnahNumber(targetNum);
        onActiveMishnahChange(targetNum);
        scrollToMishnah(targetNum);
        return;
      }

      if (key === 's' || key === 'b' || key === 'h' || key === 'e') {
        e.preventDefault();
        const targetNum = focusedMishnahNumber ?? visibleMishnahNumber ?? mishnayot[0].number;
        const targetMishnah =
          mishnayot.find((m) => m.number === targetNum) ?? mishnayot[0];
        if (!targetMishnah) return;

        if (focusedMishnahNumber === null) {
          setFocusedMishnahNumber(targetMishnah.number);
          scrollToMishnah(targetMishnah.number);
        }

        const mId = `${currentSlug}.${currentChapter}.${targetMishnah.number}`;

        if (key === 's') {
          const already = studiedIds.has(mId);
          onToggleStudied(mId);
          onShortcutFeedback?.(
            already
              ? `Unmarked Mishnah ${targetMishnah.number}`
              : `Marked Mishnah ${targetMishnah.number} as studied`
          );
        } else if (key === 'b') {
          const already = favoriteIds.has(mId);
          onToggleFavorite(targetMishnah);
          onShortcutFeedback?.(
            already
              ? `Removed bookmark on Mishnah ${targetMishnah.number}`
              : `Bookmarked Mishnah ${targetMishnah.number}`
          );
        } else if (key === 'h') {
          const already = highlights.some(
            (hl) => hl.mishnahId === mId && hl.language === 'full'
          );
          handleToggleFullMishnahHighlight(targetMishnah);
          onShortcutFeedback?.(
            already
              ? `Removed highlight on Mishnah ${targetMishnah.number}`
              : `Highlighted Mishnah ${targetMishnah.number}`
          );
        } else if (key === 'e') {
          const hasCommentary = Boolean(
            targetMishnah.explanation || targetMishnah.bartenuraHe
          );
          if (!hasCommentary) {
            onShortcutFeedback?.(`No commentary for Mishnah ${targetMishnah.number}`);
            return;
          }
          if (prefs.showCommentary) {
            onUpdatePrefs({ showCommentary: false });
            onShortcutFeedback?.('Commentary hidden');
          } else {
            const willExpand = !expandedCommentary[targetMishnah.number];
            setExpandedCommentary((prev) => ({
              ...prev,
              [targetMishnah.number]: willExpand,
            }));
            onShortcutFeedback?.(
              willExpand
                ? `Commentary shown for Mishnah ${targetMishnah.number}`
                : `Commentary hidden for Mishnah ${targetMishnah.number}`
            );
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [
    shortcutsModalOpen,
    chapterData,
    focusedMishnahNumber,
    visibleMishnahNumber,
    currentSlug,
    currentChapter,
    studiedIds,
    favoriteIds,
    highlights,
    prefs.showCommentary,
    expandedCommentary,
    selectionMenu,
    displayMenuOpen,
    mobileSettingsOpen,
    onActiveMishnahChange,
    onToggleStudied,
    onToggleFavorite,
    onUpdatePrefs,
    onShortcutFeedback,
  ]);

  const displayModes: Array<{ id: DisplayMode; label: string }> = [
    { id: 'bilingual', label: 'Bilingual' },
    { id: 'hebrew', label: 'Hebrew' },
    { id: 'english', label: 'English' },
  ];

  const layoutOptions: Array<{
    id: BilingualLayout;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'stacked', label: 'Stacked', icon: Rows2 },
    { id: 'side-by-side', label: 'Side-by-Side', icon: Columns2 },
  ];

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#FBF9F5] dark:bg-[#141210]">
      {/* Calm, Single-Row Workspace Toolbar with Live Position & Reading Progress Bar */}
      <div className="no-print sticky top-0 z-20 relative bg-[#FBF9F5]/95 dark:bg-[#141210]/95 backdrop-blur-sm border-b border-stone-200/80 dark:border-stone-800/80">
        <div className="flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 py-2">
          {/* Left: TOC Toggle + Live Reading Breadcrumb */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {!prefs.focusMode && (
              <button
                type="button"
                onClick={onToggleSidebar}
                className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-2 rounded-md text-stone-600 dark:text-stone-400 hover:text-[#1C1917] dark:hover:text-[#EFECE6] hover:bg-stone-200/50 dark:hover:bg-stone-800/60 transition-colors cursor-pointer shrink-0 inline-flex items-center justify-center gap-1.5"
                aria-label={sidebarOpen ? 'Hide table of contents' : 'Show table of contents'}
                title={sidebarOpen ? 'Hide Table of Contents (T)' : 'Show Table of Contents (T)'}
              >
                <PanelLeft className="w-4 h-4" />
                <span className="sm:hidden text-xs font-medium">TOC</span>
              </button>
            )}

            <div className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400 min-w-0 truncate">
              {order && <span className="hidden xl:inline whitespace-nowrap">{order.name}</span>}
              {order && (
                <span className="hidden xl:inline" aria-hidden="true">
                  ·
                </span>
              )}
              <span className="font-medium text-[#1C1917] dark:text-[#EFECE6] truncate">
                {tractate?.name ?? currentSlug}
              </span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap tabular-nums">Ch. {currentChapter}</span>
              {chapterData && chapterData.mishnayot.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap tabular-nums text-[#1E3A5F] dark:text-[#7DA5D8] font-medium">
                    M. {visibleMishnahNumber}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Mobile Compact Trigger for Goal + Display Bottom Sheet */}
          <div className="flex sm:hidden items-center gap-1 shrink-0">
            <DailyGoalControl
              dailyGoal={dailyGoal}
              onUpdateTarget={onUpdateDailyGoalTarget}
            />
            <button
              type="button"
              onClick={() => setMobileSettingsOpen(true)}
              className="min-h-[44px] px-2.5 py-2 rounded-md border border-stone-300/80 dark:border-stone-700/80 text-xs font-medium text-stone-700 dark:text-stone-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Display</span>
            </button>
          </div>

          {/* Desktop / Tablet Streamlined Single-Row Reading Controls */}
          <div className="hidden sm:flex items-center gap-2 lg:gap-2.5 shrink-0">
            <DailyGoalControl
              dailyGoal={dailyGoal}
              onUpdateTarget={onUpdateDailyGoalTarget}
            />

            <div
              className="inline-flex items-center p-0.5 rounded-md bg-stone-200/70 dark:bg-stone-800/80"
              role="group"
              aria-label="Text language mode"
            >
              {displayModes.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onUpdatePrefs({ displayMode: mode.id })}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    prefs.displayMode === mode.id
                      ? 'bg-[#FBF9F5] dark:bg-[#26221E] text-[#1C1917] dark:text-[#EFECE6] shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-[#1C1917] dark:hover:text-[#EFECE6]'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onUpdatePrefs({ showCommentary: !prefs.showCommentary })}
              title="Toggle commentary (C)"
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                prefs.showCommentary
                  ? 'border-[#1E3A5F] dark:border-[#7DA5D8] bg-[#1E3A5F]/10 dark:bg-[#7DA5D8]/15 text-[#1E3A5F] dark:text-[#7DA5D8]'
                  : 'border-stone-300/80 dark:border-stone-700/80 text-stone-600 dark:text-stone-400 hover:text-[#1C1917] dark:hover:text-[#EFECE6]'
              }`}
            >
              Commentary
            </button>

            {/* Unified Display, Layout & Typography Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setDisplayMenuOpen((v) => !v)}
                aria-expanded={displayMenuOpen}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  displayMenuOpen
                    ? 'border-[#1E3A5F] dark:border-[#7DA5D8] bg-[#1E3A5F]/10 dark:bg-[#7DA5D8]/15 text-[#1E3A5F] dark:text-[#7DA5D8]'
                    : 'border-stone-300/80 dark:border-stone-700/80 text-stone-600 dark:text-stone-400 hover:text-[#1C1917] dark:hover:text-[#EFECE6]'
                }`}
                title="Fonts, text size, spacing, and reading layout"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Display</span>
              </button>

              {displayMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setDisplayMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    role="dialog"
                    aria-label="Reader display and typography settings"
                    className="absolute right-0 mt-2 z-40 w-80 max-h-[80vh] overflow-y-auto rounded-lg bg-[#FBF9F5] dark:bg-[#1C1917] border border-stone-200 dark:border-stone-800 shadow-xl p-4 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                        Reading Display
                      </p>
                      <button
                        type="button"
                        onClick={() => setDisplayMenuOpen(false)}
                        className="p-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 cursor-pointer"
                        aria-label="Close display settings"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Text Size */}
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-stone-600 dark:text-stone-400">
                        Text Size
                      </span>
                      <div className="inline-flex items-center border border-stone-300/80 dark:border-stone-700/80 rounded-md divide-x divide-stone-300/80 dark:divide-stone-700/80">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePrefs({ fontSizeStep: Math.max(-2, prefs.fontSizeStep - 1) })
                          }
                          disabled={prefs.fontSizeStep <= -2}
                          className="px-3 py-1 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-200/50 dark:hover:bg-stone-800/60 disabled:opacity-35 cursor-pointer"
                          title="Smaller text (-)"
                        >
                          A-
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdatePrefs({ fontSizeStep: 0 })}
                          className="px-2.5 py-1 text-[11px] tabular-nums text-stone-500 dark:text-stone-400 hover:text-[#1C1917] dark:hover:text-[#EFECE6] cursor-pointer"
                          title="Reset text size"
                        >
                          {Math.round(100 + prefs.fontSizeStep * 10)}%
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePrefs({ fontSizeStep: Math.min(3, prefs.fontSizeStep + 1) })
                          }
                          disabled={prefs.fontSizeStep >= 3}
                          className="px-3 py-1 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-200/50 dark:hover:bg-stone-800/60 disabled:opacity-35 cursor-pointer"
                          title="Larger text (+)"
                        >
                          A+
                        </button>
                      </div>
                    </div>

                    {/* Bilingual Layout Switch */}
                    {prefs.displayMode === 'bilingual' && (
                      <div className="space-y-1.5 pt-2 border-t border-stone-200 dark:border-stone-800">
                        <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                          Bilingual Layout
                        </p>
                        <div className="grid grid-cols-2 gap-1 p-0.5 rounded-md bg-stone-200/70 dark:bg-stone-800">
                          {layoutOptions.map((opt) => {
                            const Icon = opt.icon;
                            const active = (prefs.bilingualLayout || 'stacked') === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => onUpdatePrefs({ bilingualLayout: opt.id })}
                                className={`py-1.5 px-2 text-xs font-medium rounded transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                                  active
                                    ? 'bg-[#FBF9F5] dark:bg-[#26221E] text-[#1C1917] dark:text-[#EFECE6] shadow-xs'
                                    : 'text-stone-600 dark:text-stone-400'
                                }`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                                <span>{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Line Spacing */}
                    <div className="space-y-1.5 pt-2 border-t border-stone-200 dark:border-stone-800">
                      <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                        Line Spacing
                      </p>
                      <div className="grid grid-cols-3 gap-1 p-0.5 rounded-md bg-stone-200/70 dark:bg-stone-800">
                        {LINE_SPACING_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onUpdatePrefs({ lineSpacing: opt.id })}
                            className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                              (prefs.lineSpacing || 'comfortable') === opt.id
                                ? 'bg-[#FBF9F5] dark:bg-[#26221E] text-[#1C1917] dark:text-[#EFECE6] shadow-xs'
                                : 'text-stone-600 dark:text-stone-400'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Hebrew Reader Fonts */}
                    <div className="space-y-1.5 pt-2 border-t border-stone-200 dark:border-stone-800">
                      <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                        Hebrew Script
                      </p>
                      <div className="space-y-1">
                        {HEBREW_FONT_OPTIONS.map((font) => {
                          const active = (prefs.hebrewFont || 'frank-ruhl') === font.id;
                          return (
                            <button
                              key={font.id}
                              type="button"
                              onClick={() => onUpdatePrefs({ hebrewFont: font.id })}
                              className={`w-full px-3 py-2 rounded-md border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#1E3A5F] dark:border-[#7DA5D8] bg-[#1E3A5F]/8 dark:bg-[#7DA5D8]/12'
                                  : 'border-transparent hover:bg-stone-200/50 dark:hover:bg-stone-800/60'
                              }`}
                            >
                              <div className="min-w-0">
                                <span className="block text-xs font-medium text-[#1C1917] dark:text-[#EFECE6]">
                                  {font.label}
                                </span>
                                <span className="block text-[10px] text-stone-500 dark:text-stone-400">
                                  {font.styleNote}
                                </span>
                              </div>
                              <span
                                dir="rtl"
                                style={{ fontFamily: font.fontFamily }}
                                className="text-base text-[#1C1917] dark:text-[#EFECE6] shrink-0"
                              >
                                שְׁמַע
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* English Reader Fonts */}
                    <div className="space-y-1.5 pt-2 border-t border-stone-200 dark:border-stone-800">
                      <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                        English Translation &amp; Commentary
                      </p>
                      <div className="space-y-1">
                        {ENGLISH_FONT_OPTIONS.map((font) => {
                          const active = (prefs.englishFont || 'source-serif') === font.id;
                          return (
                            <button
                              key={font.id}
                              type="button"
                              onClick={() => onUpdatePrefs({ englishFont: font.id })}
                              className={`w-full px-3 py-2 rounded-md border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#1E3A5F] dark:border-[#7DA5D8] bg-[#1E3A5F]/8 dark:bg-[#7DA5D8]/12'
                                  : 'border-transparent hover:bg-stone-200/50 dark:hover:bg-stone-800/60'
                              }`}
                            >
                              <div className="min-w-0">
                                <span
                                  style={{ fontFamily: font.fontFamily }}
                                  className="block text-sm text-[#1C1917] dark:text-[#EFECE6]"
                                >
                                  {font.label}
                                </span>
                                <span className="block text-[10px] text-stone-500 dark:text-stone-400">
                                  {font.styleNote}
                                </span>
                              </div>
                              {active && (
                                <Check className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#7DA5D8] shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Print Action */}
                    <div className="pt-2 border-t border-stone-200 dark:border-stone-800">
                      <button
                        type="button"
                        onClick={() => {
                          setDisplayMenuOpen(false);
                          window.print();
                        }}
                        className="w-full px-3 py-2 rounded-md border border-stone-300/80 dark:border-stone-700 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-200/50 dark:hover:bg-stone-800/70 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print Chapter</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdatePrefs({ theme: prefs.theme === 'dark' ? 'light' : 'dark' })
              }
              className="p-1.5 rounded-md text-stone-600 dark:text-stone-400 hover:text-[#1C1917] dark:hover:text-[#EFECE6] hover:bg-stone-200/50 dark:hover:bg-stone-800/60 transition-colors cursor-pointer"
              aria-label={prefs.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={prefs.theme === 'dark' ? 'Light mode (D)' : 'Dark mode (D)'}
            >
              {prefs.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenShortcuts}
              className="hidden md:inline-flex p-1.5 rounded-md text-stone-600 dark:text-stone-400 hover:text-[#1C1917] dark:hover:text-[#EFECE6] hover:bg-stone-200/50 dark:hover:bg-stone-800/60 transition-colors cursor-pointer"
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
            >
              <Keyboard className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onUpdatePrefs({ focusMode: !prefs.focusMode })}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                prefs.focusMode
                  ? 'bg-[#1E3A5F] dark:bg-[#2C4F7C] text-[#FBF9F5]'
                  : 'text-stone-600 dark:text-stone-400 hover:text-[#1C1917] dark:hover:text-[#EFECE6] hover:bg-stone-200/50 dark:hover:bg-stone-800/60'
              }`}
              aria-label={
                prefs.focusMode ? 'Exit distraction-free mode' : 'Enter distraction-free mode'
              }
              title={prefs.focusMode ? 'Exit Focus Mode (F / Esc)' : 'Distraction-Free Focus Mode (F)'}
            >
              {prefs.focusMode ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Whisper-Thin Chapter Scroll Progress Track */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-transparent overflow-hidden"
        >
          <div
            className="h-full bg-[#1E3A5F]/65 dark:bg-[#7DA5D8]/70 transition-[transform] duration-150 ease-out origin-left"
            style={{ transform: `scaleX(${scrollProgress / 100})` }}
          />
        </div>
      </div>

      {/* Floating Inline Highlight Selection Popover */}
      {selectionMenu && (
        <div
          className="no-print fixed z-50 flex items-center gap-2 px-3 py-2 rounded-lg bg-[#1C1917] dark:bg-[#26221E] text-[#FBF9F5] border border-stone-700 shadow-xl"
          style={{ top: `${selectionMenu.top}px`, left: `${selectionMenu.left}px` }}
          onMouseDown={(e) => e.preventDefault()}
        >
          <span className="text-[11px] font-medium text-stone-300 pr-1">Highlight:</span>
          {(['amber', 'sage', 'lapis'] as HighlightColor[]).map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => applySelectionHighlight(color)}
              className={`w-5 h-5 rounded-full border border-white/40 hover:scale-110 transition-transform cursor-pointer ${HIGHLIGHT_SWATCHES[color].swatchClass}`}
              aria-label={`Highlight in ${HIGHLIGHT_SWATCHES[color].label}`}
              title={HIGHLIGHT_SWATCHES[color].label}
            />
          ))}
          <button
            type="button"
            onClick={() => setSelectionMenu(null)}
            className="ml-1 p-0.5 text-stone-400 hover:text-white cursor-pointer"
            aria-label="Close highlight menu"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {activeHighlightToast && (
        <div
          role="status"
          className="no-print fixed bottom-20 md:bottom-5 right-5 z-40 px-3.5 py-2 rounded-md bg-[#1C1917] dark:bg-[#EFECE6] text-[#FBF9F5] dark:text-[#141210] text-xs font-medium shadow-lg"
        >
          {activeHighlightToast}
        </div>
      )}

      {/* Mobile Reading Display Bottom Sheet */}
      {mobileSettingsOpen && (
        <div className="no-print sm:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div
            className="flex-1 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setMobileSettingsOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Reading display settings"
            className="max-h-[82vh] overflow-y-auto rounded-t-2xl bg-[#FBF9F5] dark:bg-[#1C1917] border-t border-stone-200 dark:border-stone-800 px-5 pt-3 pb-8 space-y-5 shadow-2xl"
          >
            <div className="w-10 h-1 rounded-full bg-stone-300 dark:bg-stone-700 mx-auto" />

            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-lg font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                Reading Display
              </h2>
              <button
                type="button"
                onClick={() => setMobileSettingsOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-stone-500 cursor-pointer"
                aria-label="Close display settings"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Language Mode */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Text Language</p>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-stone-200/70 dark:bg-stone-800">
                {displayModes.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onUpdatePrefs({ displayMode: mode.id })}
                    className={`min-h-[40px] rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      prefs.displayMode === mode.id
                        ? 'bg-[#FBF9F5] dark:bg-[#2A2622] text-[#1C1917] dark:text-[#EFECE6] shadow-xs'
                        : 'text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Hebrew Font Selector */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Hebrew Font</p>
              <div className="grid grid-cols-2 gap-1.5">
                {HEBREW_FONT_OPTIONS.map((font) => {
                  const active = (prefs.hebrewFont || 'frank-ruhl') === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => onUpdatePrefs({ hebrewFont: font.id })}
                      className={`min-h-[44px] px-3 py-2 rounded-md border text-left flex items-center justify-between gap-2 cursor-pointer ${
                        active
                          ? 'border-[#1E3A5F] dark:border-[#7DA5D8] bg-[#1E3A5F]/10 dark:bg-[#7DA5D8]/15 text-[#1C1917] dark:text-[#EFECE6]'
                          : 'border-stone-300/80 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      <span className="text-xs font-medium truncate">{font.label}</span>
                      <span
                        dir="rtl"
                        style={{ fontFamily: font.fontFamily }}
                        className="text-base shrink-0"
                      >
                        אב
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* English Font Selector */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">English Font</p>
              <div className="grid grid-cols-2 gap-1.5">
                {ENGLISH_FONT_OPTIONS.map((font) => {
                  const active = (prefs.englishFont || 'source-serif') === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => onUpdatePrefs({ englishFont: font.id })}
                      style={{ fontFamily: font.fontFamily }}
                      className={`min-h-[44px] px-3 py-2 rounded-md border text-left text-xs truncate cursor-pointer ${
                        active
                          ? 'border-[#1E3A5F] dark:border-[#7DA5D8] bg-[#1E3A5F]/10 dark:bg-[#7DA5D8]/15 text-[#1C1917] dark:text-[#EFECE6] font-semibold'
                          : 'border-stone-300/80 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      {font.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Line Spacing */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Line Spacing</p>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-stone-200/70 dark:bg-stone-800">
                {LINE_SPACING_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdatePrefs({ lineSpacing: opt.id })}
                    className={`min-h-[40px] rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      (prefs.lineSpacing || 'comfortable') === opt.id
                        ? 'bg-[#FBF9F5] dark:bg-[#2A2622] text-[#1C1917] dark:text-[#EFECE6] shadow-xs'
                        : 'text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Text Size */}
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-[#1C1917] dark:text-[#EFECE6]">Text Size</span>
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePrefs({ fontSizeStep: Math.max(-2, prefs.fontSizeStep - 1) })
                  }
                  disabled={prefs.fontSizeStep <= -2}
                  className="min-h-[44px] min-w-[52px] rounded-md border border-stone-300 dark:border-stone-700 text-sm font-medium text-stone-800 dark:text-stone-200 disabled:opacity-35 cursor-pointer"
                >
                  A-
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePrefs({ fontSizeStep: Math.min(3, prefs.fontSizeStep + 1) })
                  }
                  disabled={prefs.fontSizeStep >= 3}
                  className="min-h-[44px] min-w-[52px] rounded-md border border-stone-300 dark:border-stone-700 text-sm font-medium text-stone-800 dark:text-stone-200 disabled:opacity-35 cursor-pointer"
                >
                  A+
                </button>
              </div>
            </div>

            {/* Toggles */}
            <div className="space-y-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  onUpdatePrefs({ theme: prefs.theme === 'dark' ? 'light' : 'dark' })
                }
                className="w-full min-h-[44px] px-4 rounded-md border border-stone-300/80 dark:border-stone-700 flex items-center justify-between text-sm text-[#1C1917] dark:text-[#EFECE6] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  {prefs.theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-stone-500 dark:text-stone-400" />
                  ) : (
                    <Moon className="w-4 h-4 text-stone-500 dark:text-stone-400" />
                  )}
                  <span>Appearance</span>
                </span>
                <span className="text-xs font-medium text-[#1E3A5F] dark:text-[#7DA5D8]">
                  {prefs.theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onUpdatePrefs({ showCommentary: !prefs.showCommentary })}
                className="w-full min-h-[44px] px-4 rounded-md border border-stone-300/80 dark:border-stone-700 flex items-center justify-between text-sm text-[#1C1917] dark:text-[#EFECE6] cursor-pointer"
              >
                <span>Show Commentary</span>
                <span className="text-xs font-medium text-[#1E3A5F] dark:text-[#7DA5D8]">
                  {prefs.showCommentary ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onUpdatePrefs({ focusMode: !prefs.focusMode });
                  setMobileSettingsOpen(false);
                }}
                className="w-full min-h-[44px] px-4 rounded-md border border-stone-300/80 dark:border-stone-700 flex items-center justify-between text-sm text-[#1C1917] dark:text-[#EFECE6] cursor-pointer"
              >
                <span>Distraction-Free Focus Mode</span>
                <span className="text-xs font-medium text-[#1E3A5F] dark:text-[#7DA5D8]">
                  {prefs.focusMode ? 'On' : 'Off'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Reading Canvas */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-4 sm:px-10 pt-8 pb-24 sm:py-12 md:pb-16"
        onScroll={handleContainerScroll}
      >
        <article
          className={`mx-auto transition-[max-width] duration-200 ${
            isSideBySide ? 'max-w-5xl' : 'max-w-[740px]'
          }`}
        >
          {/* Editorial Chapter Heading & Follow-Along Navigator */}
          <header className="pb-7 sm:pb-8 border-b border-stone-200 dark:border-stone-800">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
              <div>
                <p className="text-xs tracking-wide text-stone-500 dark:text-stone-400">
                  {order?.fullName ?? 'Mishnah'}
                  <span className="mx-2" aria-hidden="true">
                    ·
                  </span>
                  <span className="tabular-nums">
                    Chapter {currentChapter} of {tractate?.chapters ?? 1}
                  </span>
                  {chapterData?.isBundled || chapterData?.cachedAt ? (
                    <>
                      <span className="mx-2" aria-hidden="true">
                        ·
                      </span>
                      <span>Available offline</span>
                    </>
                  ) : null}
                  <span className="mx-2" aria-hidden="true">
                    ·
                  </span>
                  <span className="tabular-nums">
                    {saveState === 'saving'
                      ? 'Saving…'
                      : `Auto-saved ${formatSavedTime(lastSavedAt)}`}
                  </span>
                </p>
                <h1 className="mt-2 font-editorial text-2xl sm:text-4xl font-semibold text-[#1C1917] dark:text-[#EFECE6] tracking-tight text-balance">
                  {tractate?.name ?? currentSlug} · Chapter {currentChapter}
                </h1>
              </div>

              <div className="text-left sm:text-right">
                <p
                  dir="rtl"
                  className="font-hebrew text-2xl sm:text-3xl font-medium text-[#1C1917] dark:text-[#EFECE6]"
                >
                  {tractate?.heName} פרק {numberToHebrew(currentChapter)}
                </p>
              </div>
            </div>

            {/* Interactive Mishnah Jump Strip & Chapter Progress */}
            {!loading && !error && chapterData && chapterData.mishnayot.length > 0 && (
              <div className="no-print mt-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-stone-500 dark:text-stone-400">
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-[#1C1917] dark:text-[#EFECE6] tabular-nums">
                      {chapterStudiedStats.studied} of {chapterStudiedStats.total} studied
                    </span>
                    <div className="w-24 sm:w-32 h-1.5 rounded-full bg-stone-200/90 dark:bg-stone-800 overflow-hidden">
                      <div
                        className="h-full bg-[#1E3A5F] dark:bg-[#7DA5D8] transition-all duration-300"
                        style={{ width: `${chapterStudiedStats.percent}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={!prevChapterRef}
                      onClick={() =>
                        prevChapterRef &&
                        onNavigateChapter(prevChapterRef.slug, prevChapterRef.chapter, 1)
                      }
                      className="inline-flex items-center gap-1 hover:text-[#1C1917] dark:hover:text-[#EFECE6] disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-default"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>
                        {prevChapterRef?.isDifferentTractate
                          ? `${prevChapterRef.tractateName} ${prevChapterRef.chapter}`
                          : 'Prev Ch.'}
                      </span>
                    </button>
                    <span className="text-stone-300 dark:text-stone-700" aria-hidden="true">
                      |
                    </span>
                    <button
                      type="button"
                      disabled={!nextChapterRef}
                      onClick={() =>
                        nextChapterRef &&
                        onNavigateChapter(nextChapterRef.slug, nextChapterRef.chapter, 1)
                      }
                      className="inline-flex items-center gap-1 hover:text-[#1C1917] dark:hover:text-[#EFECE6] disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-default"
                    >
                      <span>
                        {nextChapterRef?.isDifferentTractate
                          ? `${nextChapterRef.tractateName} ${nextChapterRef.chapter}`
                          : 'Next Ch.'}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Numbered Mishnah Quick-Jump Strip */}
                <div
                  role="navigation"
                  aria-label="Jump to Mishnah in chapter"
                  className="flex items-center gap-1.5 flex-wrap pt-1"
                >
                  <span className="text-[11px] text-stone-500 dark:text-stone-400 mr-1">
                    Mishnah:
                  </span>
                  {chapterData.mishnayot.map((m) => {
                    const mId = `${currentSlug}.${currentChapter}.${m.number}`;
                    const isStudied = studiedIds.has(mId);
                    const isCurrent = visibleMishnahNumber === m.number;
                    const hasNote = Boolean(mishnahNotes[mId]?.trim());
                    return (
                      <button
                        key={m.number}
                        type="button"
                        onClick={() => jumpToMishnah(m.number)}
                        title={`Jump to Mishnah ${m.number} (משנה ${numberToHebrew(m.number)})${
                          isStudied ? ' · Studied' : ''
                        }${hasNote ? ' · Has note' : ''}`}
                        className={`min-w-[32px] h-8 px-2 rounded-md text-xs tabular-nums font-medium transition-colors inline-flex items-center justify-center gap-1 cursor-pointer ${
                          isCurrent
                            ? 'bg-[#1E3A5F] dark:bg-[#2C4F7C] text-[#FBF9F5]'
                            : isStudied
                            ? 'bg-[#1E3A5F]/10 dark:bg-[#7DA5D8]/15 text-[#1E3A5F] dark:text-[#7DA5D8] border border-[#1E3A5F]/25 dark:border-[#7DA5D8]/30 hover:bg-[#1E3A5F]/15'
                            : 'bg-[#F4F0E8]/80 dark:bg-[#1C1917] text-stone-600 dark:text-stone-300 border border-stone-200/90 dark:border-stone-800 hover:border-stone-400 dark:hover:border-stone-600'
                        }`}
                      >
                        <span>{m.number}</span>
                        {isStudied && <Check className="w-3 h-3" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </header>

          {/* Loading State */}
          {loading && (
            <div className="py-16 space-y-10 animate-pulse" aria-busy="true">
              {[1, 2, 3].map((n) => (
                <div key={n} className="space-y-4">
                  <div className="h-3 w-32 bg-stone-200 dark:bg-stone-800 rounded" />
                  <div className="h-6 w-full bg-stone-200 dark:bg-stone-800 rounded" />
                  <div className="h-6 w-5/6 bg-stone-200 dark:bg-stone-800 rounded ml-auto" />
                  <div className="h-4 w-full bg-stone-200/70 dark:bg-stone-800/70 rounded mt-3" />
                </div>
              ))}
            </div>
          )}

          {/* Error / Offline Uncached State */}
          {!loading && error && (
            <div className="my-12 p-6 sm:p-8 rounded-lg border border-stone-200 dark:border-stone-800 bg-[#F4F0E8]/70 dark:bg-[#1C1917] text-center space-y-4">
              <BookOpen className="w-8 h-8 mx-auto text-stone-400" />
              <h2 className="font-editorial text-xl font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                Chapter Not Available Offline Yet
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-400 max-w-md mx-auto leading-relaxed">
                {error}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onRetry}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] dark:bg-[#2C4F7C] text-[#FBF9F5] hover:bg-[#162C49] transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Try Again</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenOfflineTab}
                  className="min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-200/50 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                >
                  Manage Offline Library
                </button>
              </div>
            </div>
          )}

          {/* Mishnayot Reading Stream */}
          {!loading && !error && chapterData && (
            <div className="divide-y divide-stone-200/90 dark:divide-stone-800/90">
              {chapterData.mishnayot.map((m) => {
                const mId = `${currentSlug}.${currentChapter}.${m.number}`;
                const isFav = favoriteIds.has(mId);
                const isStudied = studiedIds.has(mId);
                const mishnahHighlights = highlights.filter((h) => h.mishnahId === mId);
                const heHighlights = mishnahHighlights.filter((h) => h.language === 'he');
                const enHighlights = mishnahHighlights.filter((h) => h.language === 'en');
                const fullHighlight = mishnahHighlights.find((h) => h.language === 'full');
                const hasCommentary = Boolean(m.explanation || m.bartenuraHe);
                const commentaryVisible =
                  prefs.showCommentary || !!expandedCommentary[m.number];
                const savedNote = mishnahNotes[mId] || '';
                const noteOpen = !!openNoteEditors[mId];
                const isKeyboardFocused = focusedMishnahNumber === m.number;

                return (
                  <section
                    key={m.number}
                    id={`mishnah-${m.number}`}
                    data-mishnah-num={m.number}
                    className={`scroll-mt-24 py-9 sm:py-12 print-break-avoid transition-colors ${
                      fullHighlight
                        ? 'px-4 sm:px-6 -mx-4 sm:-mx-6 rounded-lg bg-amber-100/45 dark:bg-amber-900/15'
                        : isKeyboardFocused
                        ? 'px-4 sm:px-6 -mx-4 sm:-mx-6 rounded-lg bg-[#1E3A5F]/[0.03] dark:bg-[#7DA5D8]/[0.05]'
                        : ''
                    } ${
                      isKeyboardFocused
                        ? 'ring-1 ring-[#1E3A5F]/40 dark:ring-[#7DA5D8]/45'
                        : ''
                    }`}
                  >
                    {/* Clear Mishnah Anchor & Action Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-5 sm:mb-6">
                      <div className="flex items-center gap-2.5 text-xs text-stone-500 dark:text-stone-400">
                        <span className="font-semibold text-sm text-[#1E3A5F] dark:text-[#7DA5D8] tabular-nums">
                          Mishnah {m.number}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-hebrew text-base text-[#1C1917] dark:text-[#EFECE6]">
                          משנה {numberToHebrew(m.number)}
                        </span>
                      </div>

                      <div className="no-print flex items-center gap-1 sm:gap-1.5">
                        {/* Explicit, Easy-to-Understand Mark Studied Button */}
                        <button
                          type="button"
                          onClick={() => onToggleStudied(mId)}
                          className={`min-h-[38px] sm:min-h-0 px-2.5 py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isStudied
                              ? 'border-[#1E3A5F]/35 dark:border-[#7DA5D8]/40 bg-[#1E3A5F]/10 dark:bg-[#7DA5D8]/15 text-[#1E3A5F] dark:text-[#7DA5D8]'
                              : 'border-stone-300/80 dark:border-stone-700/80 text-stone-600 dark:text-stone-300 hover:border-[#1E3A5F] dark:hover:border-[#7DA5D8] hover:text-[#1C1917] dark:hover:text-[#EFECE6]'
                          }`}
                          aria-label={isStudied ? 'Unmark as studied' : 'Mark as studied'}
                          title={isStudied ? 'Studied (S)' : 'Mark as studied (S)'}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isStudied ? 'Studied' : 'Mark studied'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setOpenNoteEditors((prev) => ({ ...prev, [mId]: !prev[mId] }))
                          }
                          className={`min-h-[38px] min-w-[38px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                            noteOpen || savedNote.trim()
                              ? 'text-[#1E3A5F] dark:text-[#7DA5D8] bg-[#1E3A5F]/10 dark:bg-[#7DA5D8]/15'
                              : 'text-stone-400 hover:text-stone-700 dark:hover:text-stone-200'
                          }`}
                          aria-label={noteOpen ? 'Close study note' : 'Add or edit study note'}
                          title={savedNote.trim() ? 'Edit study note' : 'Add study note (autosaves)'}
                        >
                          <FileText className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleFullMishnahHighlight(m)}
                          className={`min-h-[38px] min-w-[38px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                            fullHighlight || mishnahHighlights.length > 0
                              ? 'text-amber-700 dark:text-amber-400 bg-amber-200/50 dark:bg-amber-900/30'
                              : 'text-stone-400 hover:text-stone-700 dark:hover:text-stone-200'
                          }`}
                          aria-label={
                            fullHighlight ? 'Remove Mishnah highlight' : 'Highlight Mishnah'
                          }
                          title={
                            fullHighlight
                              ? 'Remove highlight (H)'
                              : 'Highlight Mishnah (H) or select any words'
                          }
                        >
                          <Highlighter className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleFavorite(m)}
                          className={`min-h-[38px] min-w-[38px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                            isFav
                              ? 'text-[#1E3A5F] dark:text-[#7DA5D8]'
                              : 'text-stone-400 hover:text-stone-700 dark:hover:text-stone-200'
                          }`}
                          aria-label={isFav ? 'Remove bookmark' : 'Bookmark Mishnah'}
                          title={isFav ? 'Bookmarked (B)' : 'Bookmark Mishnah (B)'}
                        >
                          <Bookmark
                            className="w-4 h-4"
                            fill={isFav ? 'currentColor' : 'none'}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy(m)}
                          className="hidden sm:inline-flex p-1.5 rounded-md text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition-colors cursor-pointer"
                          aria-label="Copy Mishnah text"
                          title={copiedId === mId ? 'Copied' : 'Copy text'}
                        >
                          {copiedId === mId ? (
                            <Check className="w-4 h-4 text-[#1E3A5F] dark:text-[#7DA5D8]" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Text Body: Side-by-Side Bilingual OR Cleanly Separated Stacked Layout */}
                    {isSideBySide ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10 items-start">
                        {m.en && (
                          <div className="order-2 md:order-1">
                            <p
                              onMouseUp={() => handleTextSelection(m.number, 'en')}
                              onTouchEnd={() => handleTextSelection(m.number, 'en')}
                              className={`font-reader-en ${enSizeClass} text-[#292524] dark:text-[#E5E0D8] select-text`}
                            >
                              <HighlightedText
                                text={m.en}
                                highlights={enHighlights}
                                onClickHighlight={(h) => onRemoveHighlight(h.id)}
                              />
                            </p>
                          </div>
                        )}
                        {m.he && (
                          <div className="order-1 md:order-2 md:border-l md:border-stone-200/80 md:dark:border-stone-800/80 md:pl-10">
                            <p
                              dir="rtl"
                              onMouseUp={() => handleTextSelection(m.number, 'he')}
                              onTouchEnd={() => handleTextSelection(m.number, 'he')}
                              className={`font-hebrew ${heSizeClass} text-[#1C1917] dark:text-[#F4F1EC] text-right select-text`}
                            >
                              <HighlightedText
                                text={m.he}
                                highlights={heHighlights}
                                onClickHighlight={(h) => onRemoveHighlight(h.id)}
                              />
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div>
                        {/* Vocalized Hebrew Text */}
                        {prefs.displayMode !== 'english' && m.he && (
                          <p
                            dir="rtl"
                            onMouseUp={() => handleTextSelection(m.number, 'he')}
                            onTouchEnd={() => handleTextSelection(m.number, 'he')}
                            className={`font-hebrew ${heSizeClass} text-[#1C1917] dark:text-[#F4F1EC] text-right select-text`}
                          >
                            <HighlightedText
                              text={m.he}
                              highlights={heHighlights}
                              onClickHighlight={(h) => onRemoveHighlight(h.id)}
                            />
                          </p>
                        )}

                        {/* English Translation with Quiet Hairline Breathing Room */}
                        {prefs.displayMode !== 'hebrew' && m.en && (
                          <div
                            className={
                              prefs.displayMode === 'bilingual' && m.he
                                ? 'mt-5 sm:mt-6 pt-5 sm:pt-6 border-t border-stone-200/60 dark:border-stone-800/60'
                                : ''
                            }
                          >
                            <p
                              onMouseUp={() => handleTextSelection(m.number, 'en')}
                              onTouchEnd={() => handleTextSelection(m.number, 'en')}
                              className={`font-reader-en ${enSizeClass} text-[#292524] dark:text-[#E5E0D8] select-text`}
                            >
                              <HighlightedText
                                text={m.en}
                                highlights={enHighlights}
                                onClickHighlight={(h) => onRemoveHighlight(h.id)}
                              />
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Inline Autosaved Personal Study Note */}
                    {noteOpen ? (
                      <div className="no-print mt-5 p-4 rounded-md bg-[#F4F0E8]/80 dark:bg-[#1C1917] border border-stone-200/90 dark:border-stone-800 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#1C1917] dark:text-[#EFECE6]">
                            Study Note · Mishnah {m.number}
                          </span>
                          <div className="flex items-center gap-3 text-stone-500 dark:text-stone-400">
                            <span>{saveState === 'saving' ? 'Saving…' : 'Auto-saved'}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setOpenNoteEditors((prev) => ({ ...prev, [mId]: false }))
                              }
                              className="text-stone-500 hover:text-[#1C1917] dark:hover:text-[#EFECE6] cursor-pointer"
                            >
                              Done
                            </button>
                          </div>
                        </div>
                        <textarea
                          rows={3}
                          value={savedNote}
                          onChange={(e) => onUpdateMishnahNote(mId, e.target.value)}
                          placeholder="Write your notes, questions, or insights on this Mishnah — saved automatically as you type…"
                          className="w-full px-3 py-2 text-sm rounded-md bg-[#FBF9F5] dark:bg-[#141210] border border-stone-300/80 dark:border-stone-700 text-[#1C1917] dark:text-[#EFECE6] placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A5F] dark:focus:border-[#7DA5D8] resize-y leading-relaxed"
                        />
                      </div>
                    ) : savedNote.trim() ? (
                      <button
                        type="button"
                        onClick={() =>
                          setOpenNoteEditors((prev) => ({ ...prev, [mId]: true }))
                        }
                        className="no-print mt-5 w-full text-left px-4 py-3 rounded-md bg-[#F4F0E8]/60 dark:bg-[#1C1917]/80 border border-stone-200/80 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 transition-colors cursor-pointer"
                      >
                        <p className="text-[11px] font-medium text-[#1E3A5F] dark:text-[#7DA5D8]">
                          Your Note
                        </p>
                        <p className="mt-1 text-xs text-stone-700 dark:text-stone-300 line-clamp-2 whitespace-pre-line leading-relaxed">
                          {savedNote}
                        </p>
                      </button>
                    ) : null}

                    {/* Commentary & Explanation Section */}
                    {hasCommentary && (
                      <div className="mt-5 sm:mt-6">
                        {!prefs.showCommentary && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedCommentary((prev) => ({
                                ...prev,
                                [m.number]: !prev[m.number],
                              }))
                            }
                            className="no-print min-h-[36px] text-xs font-medium text-[#1E3A5F] dark:text-[#7DA5D8] hover:underline cursor-pointer"
                          >
                            {commentaryVisible ? 'Hide Commentary' : 'Show Commentary'}
                          </button>
                        )}

                        {commentaryVisible && (
                          <div className="mt-3 p-5 sm:p-6 rounded-md bg-[#F4F0E8]/80 dark:bg-[#1C1917] border border-stone-200/80 dark:border-stone-800 space-y-4">
                            <p className="text-xs font-semibold text-[#1E3A5F] dark:text-[#7DA5D8]">
                              Explanation &amp; Commentary
                            </p>
                            {m.explanation && (
                              <div className="font-reader-en text-[15px] leading-[1.8] text-stone-700 dark:text-stone-300 space-y-2 whitespace-pre-line">
                                {m.explanation}
                              </div>
                            )}
                            {m.bartenuraHe && prefs.displayMode !== 'english' && (
                              <div className="pt-3 border-t border-stone-200/80 dark:border-stone-800">
                                <p className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-2">
                                  Rabbi Ovadia of Bartenura · ר״ע מברטנורא
                                </p>
                                <p
                                  dir="rtl"
                                  className="font-hebrew text-base leading-relaxed text-stone-700 dark:text-stone-300 text-right"
                                >
                                  {m.bartenuraHe}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}

          {/* Seamless Chapter Completion & Cross-Tractate Continuation Footer */}
          {!loading && !error && chapterData && (
            <footer className="no-print mt-8 pt-8 border-t border-stone-200 dark:border-stone-800 space-y-6">
              {chapterStudiedStats.unstudiedIds.length > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg bg-[#F4F0E8]/70 dark:bg-[#1C1917] border border-stone-200/80 dark:border-stone-800">
                  <div className="text-xs text-stone-600 dark:text-stone-400">
                    <span className="font-medium text-[#1C1917] dark:text-[#EFECE6]">
                      Finished reading Chapter {currentChapter}?
                    </span>{' '}
                    Mark the remaining {chapterStudiedStats.unstudiedIds.length}{' '}
                    {chapterStudiedStats.unstudiedIds.length === 1 ? 'Mishnah' : 'Mishnayot'} as
                    studied to update your daily goal.
                  </div>
                  <button
                    type="button"
                    onClick={() => onMarkChapterStudied(chapterStudiedStats.unstudiedIds)}
                    className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] dark:bg-[#2C4F7C] text-[#FBF9F5] hover:bg-[#162C49] dark:hover:bg-[#366096] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Mark Chapter Studied</span>
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={!prevChapterRef}
                  onClick={() =>
                    prevChapterRef &&
                    onNavigateChapter(prevChapterRef.slug, prevChapterRef.chapter, 1)
                  }
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-md border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-200/50 dark:hover:bg-stone-800 disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-default whitespace-nowrap"
                >
                  <ChevronLeft className="w-4 h-4 shrink-0" />
                  <span>
                    {prevChapterRef
                      ? prevChapterRef.isDifferentTractate
                        ? `${prevChapterRef.tractateName} Ch. ${prevChapterRef.chapter}`
                        : `Chapter ${prevChapterRef.chapter}`
                      : 'Start'}
                  </span>
                </button>

                <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums truncate">
                  {tractate?.name} · {currentChapter} / {tractate?.chapters ?? 1}
                </span>

                <button
                  type="button"
                  disabled={!nextChapterRef}
                  onClick={() =>
                    nextChapterRef &&
                    onNavigateChapter(nextChapterRef.slug, nextChapterRef.chapter, 1)
                  }
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-md border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-200/50 dark:hover:bg-stone-800 disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-default whitespace-nowrap"
                >
                  <span>
                    {nextChapterRef
                      ? nextChapterRef.isDifferentTractate
                        ? `${nextChapterRef.tractateName} Ch. ${nextChapterRef.chapter}`
                        : `Chapter ${nextChapterRef.chapter}`
                      : 'Complete'}
                  </span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </footer>
          )}
        </article>
      </div>
    </div>
  );
};
