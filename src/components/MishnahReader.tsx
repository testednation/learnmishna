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
  Download,
  FileText,
  Highlighter,
  Keyboard,
  Maximize2,
  MessageSquare,
  Minimize2,
  Moon,
  PanelLeft,
  Printer,
  RefreshCw,
  Rows2,
  ScrollText,
  Search,
  Share2,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { findGlossaryTermsInText } from '../data/mishnaicGlossary';
import { getStoriesForMishnah } from '../data/mishnahStories';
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
  SharePayload,
} from '../types/mishnah';
import { numberToHebrew } from '../utils/hebrewUtils';
import { isEditableTarget } from '../utils/keyboard';
import {
  ENGLISH_FONT_OPTIONS,
  getLineSpacingClasses,
  HEBREW_FONT_OPTIONS,
  LINE_SPACING_OPTIONS,
} from '../utils/readerFonts';
import { ACCENT_COLOR_OPTIONS, PAGE_THEME_OPTIONS } from '../utils/readerThemes';
import { DailyGoalControl } from './DailyGoalControl';
import { HIGHLIGHT_SWATCHES, HighlightedText } from './HighlightedText';
import { MishnahResourcesPanel } from './MishnahResourcesPanel';
import type { SearchReferenceTab } from './SearchReferenceModal';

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
  onShare: (payload: SharePayload) => void;
  onOpenStory: (storyId: string) => void;
  onRetry: () => void;
  onOpenOfflineTab: () => void;
  onOpenShortcuts: () => void;
  onShortcutFeedback?: (message: string) => void;
  onOpenStudyHistory?: () => void;
  onOpenSearchModal?: (tab?: SearchReferenceTab, query?: string) => void;
  onOpenFeedback?: () => void;
  exportingPdf?: boolean;
  onDownloadPdf?: () => void;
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
  onShare,
  onOpenStory,
  onRetry,
  onOpenOfflineTab,
  onOpenShortcuts,
  onShortcutFeedback,
  onOpenStudyHistory,
  onOpenSearchModal,
  onOpenFeedback,
  exportingPdf = false,
  onDownloadPdf,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedCommentary, setExpandedCommentary] = useState<Record<number, boolean>>({});
  const [openNoteEditors, setOpenNoteEditors] = useState<Record<string, boolean>>({});
  const [openResourcesByMishnah, setOpenResourcesByMishnah] = useState<Record<number, boolean>>(
    {}
  );
  const [activeGlossaryByMishnah, setActiveGlossaryByMishnah] = useState<
    Record<number, string | null>
  >({});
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
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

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
    setOpenResourcesByMishnah({});
    setActiveGlossaryByMishnah({});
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

  const handleReaderTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, textarea, [data-no-swipe="true"]')) {
      touchStartRef.current = null;
      return;
    }
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY, time: Date.now() };
  };

  const handleReaderTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || e.changedTouches.length !== 1) return;
    if (window.getSelection()?.toString().trim()) return;

    const end = e.changedTouches[0];
    const dx = end.clientX - start.x;
    const dy = end.clientY - start.y;
    const elapsed = Date.now() - start.time;

    if (elapsed > 500 || Math.abs(dx) < 76 || Math.abs(dy) > 48 || Math.abs(dx) < Math.abs(dy) * 1.6) {
      return;
    }

    if (dx < 0 && nextChapterRef) {
      onNavigateChapter(nextChapterRef.slug, nextChapterRef.chapter, 1);
      onShortcutFeedback?.(`${nextChapterRef.tractateName} · Chapter ${nextChapterRef.chapter}`);
    } else if (dx > 0 && prevChapterRef) {
      onNavigateChapter(prevChapterRef.slug, prevChapterRef.chapter, 1);
      onShortcutFeedback?.(`${prevChapterRef.tractateName} · Chapter ${prevChapterRef.chapter}`);
    }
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

  const buildMishnahSharePayload = (m: MishnahItem): SharePayload => {
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const url = `${baseUrl}?slug=${encodeURIComponent(currentSlug)}&ch=${currentChapter}&m=${m.number}`;
    const refEn = `${tractate?.name ?? currentSlug} ${currentChapter}:${m.number}`;
    const refHe = `${tractate?.heName ?? ''} ${numberToHebrew(currentChapter)}:${numberToHebrew(
      m.number
    )}`.trim();
    const plainText = [
      `${refEn}${refHe ? ` (${refHe})` : ''}`,
      '',
      m.he,
      '',
      m.en,
      '',
      `Study in Seder Mishnah: ${url}`,
    ]
      .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
      .join('\n');

    return {
      kind: 'mishnah',
      title: refEn,
      subtitle: refHe || order?.fullName,
      reference: refEn,
      hebrewText: m.he,
      englishText: m.en,
      plainText,
      url,
    };
  };

  const buildChapterSharePayload = (): SharePayload | null => {
    if (!chapterData || chapterData.mishnayot.length === 0) return null;
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const url = `${baseUrl}?slug=${encodeURIComponent(currentSlug)}&ch=${currentChapter}`;
    const title = `${tractate?.name ?? currentSlug} · Chapter ${currentChapter}`;
    const subtitle = `${tractate?.heName ?? ''} פרק ${numberToHebrew(currentChapter)} · ${chapterData.mishnayot.length} Mishnayot`.trim();
    const first = chapterData.mishnayot[0];
    const plainText = [
      title,
      subtitle,
      '',
      `Mishnah 1:`,
      first.he,
      first.en,
      '',
      `Read the full chapter (${chapterData.mishnayot.length} Mishnayot): ${url}`,
    ].join('\n');

    return {
      kind: 'chapter',
      title,
      subtitle,
      reference: `${tractate?.name ?? currentSlug} Ch. ${currentChapter}`,
      hebrewText: first.he,
      englishText: first.en,
      plainText,
      url,
    };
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
      const left = Math.max(12, Math.min(window.innerWidth - 208, rect.left + rect.width / 2 - 96));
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
    <div className="flex-1 flex flex-col min-w-0 bg-app-canvas text-app-ink">
      {/* Calm, Single-Row Workspace Toolbar with Live Position & Reading Progress Bar */}
      <div className="no-print sticky top-0 z-20 relative pt-[env(safe-area-inset-top)] md:pt-0 bg-app-canvas/95 backdrop-blur-sm border-b border-app-hairline">
        <div className="flex items-center justify-between gap-2 sm:gap-3 px-2.5 sm:px-6 py-1.5 sm:py-2">
          {/* Left: TOC Toggle + Live Reading Breadcrumb */}
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            {!prefs.focusMode && (
              <button
                type="button"
                onClick={onToggleSidebar}
                className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 px-2 sm:p-2 rounded-md text-stone-600 dark:text-stone-400 hover:text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800/60 transition-colors active:scale-95 cursor-pointer shrink-0 inline-flex items-center justify-center gap-1.5"
                aria-label={sidebarOpen ? 'Hide table of contents' : 'Show table of contents'}
                title={sidebarOpen ? 'Hide Table of Contents (T)' : 'Show Table of Contents (T)'}
              >
                <PanelLeft className="w-4 h-4" />
                <span className="sm:hidden text-xs font-medium">TOC</span>
              </button>
            )}

            <div className="flex items-center gap-1 sm:gap-1.5 text-xs text-stone-500 dark:text-stone-400 min-w-0 truncate">
              {order && <span className="hidden xl:inline whitespace-nowrap">{order.name}</span>}
              {order && (
                <span className="hidden xl:inline" aria-hidden="true">
                  ·
                </span>
              )}
              <span className="font-medium text-app-ink truncate">
                {tractate?.name ?? currentSlug}
              </span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap tabular-nums">Ch. {currentChapter}</span>
              {chapterData && chapterData.mishnayot.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap tabular-nums text-app-accent font-medium">
                    M. {visibleMishnahNumber}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Mobile Compact Trigger for Goal + Focus Exit + Display Bottom Sheet */}
          <div className="flex sm:hidden items-center gap-1 shrink-0">
            {prefs.focusMode && (
              <button
                type="button"
                onClick={() => onUpdatePrefs({ focusMode: false })}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-md bg-app-accent active:scale-95 transition-transform cursor-pointer"
                aria-label="Exit distraction-free mode"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            )}
            <DailyGoalControl
              dailyGoal={dailyGoal}
              onUpdateTarget={onUpdateDailyGoalTarget}
              onOpenStudyHistory={onOpenStudyHistory}
            />
            <button
              type="button"
              onClick={() => setMobileSettingsOpen(true)}
              className="min-h-[44px] px-2.5 py-2 rounded-md border border-app-hairline text-xs font-medium text-app-ink inline-flex items-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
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
              onOpenStudyHistory={onOpenStudyHistory}
            />

            <div
              className="inline-flex items-center p-0.5 rounded-md bg-app-surface border border-app-hairline"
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
                      ? 'bg-app-elevated text-app-ink shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-app-ink'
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
                  ? 'border-app-accent bg-app-accent-soft text-app-accent'
                  : 'border-app-hairline text-stone-600 dark:text-stone-400 hover:text-app-ink'
              }`}
            >
              Commentary
            </button>

            {/* Unified Display, Theme, Colors, Layout & Typography Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setDisplayMenuOpen((v) => !v)}
                aria-expanded={displayMenuOpen}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  displayMenuOpen
                    ? 'border-app-accent bg-app-accent-soft text-app-accent'
                    : 'border-app-hairline text-stone-600 dark:text-stone-400 hover:text-app-ink'
                }`}
                title="Page theme, accent colors, fonts, text size, spacing, and reading layout"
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
                    aria-label="Reader display, colors, and typography settings"
                    className="absolute right-0 mt-2 z-40 w-[340px] max-h-[82vh] overflow-y-auto rounded-lg bg-app-elevated border border-app-hairline shadow-xl p-4 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-app-ink">
                        Reading Display &amp; Colors
                      </p>
                      <button
                        type="button"
                        onClick={() => setDisplayMenuOpen(false)}
                        className="p-1 text-stone-400 hover:text-app-ink cursor-pointer"
                        aria-label="Close display settings"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Page Theme Swatches */}
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                        Page Theme
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {PAGE_THEME_OPTIONS.map((t) => {
                          const active = (prefs.pageTheme || 'parchment') === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() =>
                                onUpdatePrefs({
                                  pageTheme: t.id,
                                  theme: t.isDark ? 'dark' : 'light',
                                })
                              }
                              className={`px-2.5 py-2 rounded-md border text-left flex items-center gap-2 transition-colors cursor-pointer ${
                                active
                                  ? 'border-app-accent bg-app-accent-soft'
                                  : 'border-app-hairline hover:border-stone-400 dark:hover:border-stone-600'
                              }`}
                            >
                              <span
                                className="w-4 h-4 rounded-full border border-stone-400/60 shrink-0"
                                style={{ backgroundColor: t.swatchBg }}
                                aria-hidden="true"
                              />
                              <span className="text-xs font-medium text-app-ink truncate">
                                {t.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Accent Color Swatches */}
                    <div className="space-y-1.5 pt-2 border-t border-app-hairline">
                      <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                        Accent Color
                      </p>
                      <div className="grid grid-cols-4 gap-1.5">
                        {ACCENT_COLOR_OPTIONS.map((a) => {
                          const active = (prefs.accentColor || 'tekhelet') === a.id;
                          const swatch = prefs.theme === 'dark' ? a.dark.main : a.light.main;
                          return (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => onUpdatePrefs({ accentColor: a.id })}
                              title={`${a.label} — ${a.note}`}
                              className={`py-2 px-1.5 rounded-md border flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                                active
                                  ? 'border-app-accent bg-app-accent-soft'
                                  : 'border-app-hairline hover:border-stone-400 dark:hover:border-stone-600'
                              }`}
                            >
                              <span
                                className="w-4 h-4 rounded-full border border-black/15"
                                style={{ backgroundColor: swatch }}
                                aria-hidden="true"
                              />
                              <span className="text-[11px] font-medium text-app-ink">
                                {a.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Text Size */}
                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-app-hairline">
                      <span className="text-xs font-medium text-stone-600 dark:text-stone-400">
                        Text Size
                      </span>
                      <div className="inline-flex items-center border border-app-hairline rounded-md divide-x divide-stone-300/80 dark:divide-stone-700/80">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePrefs({ fontSizeStep: Math.max(-2, prefs.fontSizeStep - 1) })
                          }
                          disabled={prefs.fontSizeStep <= -2}
                          className="px-3 py-1 text-xs font-medium text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800/60 disabled:opacity-35 cursor-pointer"
                          title="Smaller text (-)"
                        >
                          A-
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdatePrefs({ fontSizeStep: 0 })}
                          className="px-2.5 py-1 text-[11px] tabular-nums text-stone-500 dark:text-stone-400 hover:text-app-ink cursor-pointer"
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
                          className="px-3 py-1 text-xs font-medium text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800/60 disabled:opacity-35 cursor-pointer"
                          title="Larger text (+)"
                        >
                          A+
                        </button>
                      </div>
                    </div>

                    {/* Bilingual Layout Switch */}
                    {prefs.displayMode === 'bilingual' && (
                      <div className="space-y-1.5 pt-2 border-t border-app-hairline">
                        <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                          Bilingual Layout
                        </p>
                        <div className="grid grid-cols-2 gap-1 p-0.5 rounded-md bg-app-surface">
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
                                    ? 'bg-app-elevated text-app-ink shadow-xs'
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
                    <div className="space-y-1.5 pt-2 border-t border-app-hairline">
                      <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                        Line Spacing
                      </p>
                      <div className="grid grid-cols-3 gap-1 p-0.5 rounded-md bg-app-surface">
                        {LINE_SPACING_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onUpdatePrefs({ lineSpacing: opt.id })}
                            className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                              (prefs.lineSpacing || 'comfortable') === opt.id
                                ? 'bg-app-elevated text-app-ink shadow-xs'
                                : 'text-stone-600 dark:text-stone-400'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Hebrew Reader Fonts (8 curated scripts) */}
                    <div className="space-y-1.5 pt-2 border-t border-app-hairline">
                      <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                        Hebrew Script ({HEBREW_FONT_OPTIONS.length})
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
                                  ? 'border-app-accent bg-app-accent-soft'
                                  : 'border-transparent hover:bg-stone-200/50 dark:hover:bg-stone-800/60'
                              }`}
                            >
                              <div className="min-w-0">
                                <span className="block text-xs font-medium text-app-ink">
                                  {font.label}
                                </span>
                                <span className="block text-[10px] text-stone-500 dark:text-stone-400">
                                  {font.styleNote}
                                </span>
                              </div>
                              <span
                                dir="rtl"
                                style={{ fontFamily: font.fontFamily }}
                                className="text-base text-app-ink shrink-0"
                              >
                                שְׁמַע
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* English Reader Fonts (8 curated typefaces) */}
                    <div className="space-y-1.5 pt-2 border-t border-app-hairline">
                      <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                        English Translation &amp; Commentary ({ENGLISH_FONT_OPTIONS.length})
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
                                  ? 'border-app-accent bg-app-accent-soft'
                                  : 'border-transparent hover:bg-stone-200/50 dark:hover:bg-stone-800/60'
                              }`}
                            >
                              <div className="min-w-0">
                                <span
                                  style={{ fontFamily: font.fontFamily }}
                                  className="block text-sm text-app-ink"
                                >
                                  {font.label}
                                </span>
                                <span className="block text-[10px] text-stone-500 dark:text-stone-400">
                                  {font.styleNote}
                                </span>
                              </div>
                              {active && (
                                <Check className="w-3.5 h-3.5 text-app-accent shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Print Action */}
                    <div className="pt-2 border-t border-app-hairline">
                      <button
                        type="button"
                        onClick={() => {
                          setDisplayMenuOpen(false);
                          window.print();
                        }}
                        className="w-full px-3 py-2 rounded-md border border-app-hairline text-xs font-medium text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800/70 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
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
              onClick={() => {
                const nextDark = prefs.theme !== 'dark';
                onUpdatePrefs({
                  theme: nextDark ? 'dark' : 'light',
                  pageTheme: nextDark ? 'night' : 'parchment',
                });
              }}
              className="p-1.5 rounded-md text-stone-600 dark:text-stone-400 hover:text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800/60 transition-colors cursor-pointer"
              aria-label={prefs.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={prefs.theme === 'dark' ? 'Light mode (D)' : 'Dark mode (D)'}
            >
              {prefs.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {onOpenSearchModal && (
              <button
                type="button"
                onClick={() => onOpenSearchModal('search')}
                className="p-1.5 rounded-md text-stone-600 dark:text-stone-400 hover:text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800/60 transition-colors cursor-pointer"
                aria-label="Search text, sages, glossary and shiurim"
                title="Search text, sages & glossary (⌘K)"
              >
                <Search className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onOpenShortcuts}
              className="hidden md:inline-flex p-1.5 rounded-md text-stone-600 dark:text-stone-400 hover:text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800/60 transition-colors cursor-pointer"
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
                  ? 'bg-app-accent'
                  : 'text-stone-600 dark:text-stone-400 hover:text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800/60'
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
            className="h-full transition-[transform] duration-150 ease-out origin-left opacity-75"
            style={{
              transform: `scaleX(${scrollProgress / 100})`,
              backgroundColor: 'var(--app-accent)',
            }}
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
          className="no-print fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-5 right-4 sm:right-5 z-40 px-3.5 py-2 rounded-md bg-[#1C1917] dark:bg-[#EFECE6] text-[#FBF9F5] dark:text-[#141210] text-xs font-medium shadow-lg"
        >
          {activeHighlightToast}
        </div>
      )}

      {/* Mobile Reading Display Bottom Sheet */}
      {mobileSettingsOpen && (
        <div className="no-print sm:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div
            className="flex-1 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileSettingsOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Reading display settings"
            className="max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-app-elevated border-t border-app-hairline px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-5 shadow-2xl"
          >
            <div className="w-10 h-1.5 rounded-full bg-stone-300 dark:bg-stone-700 mx-auto" />

            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-lg font-semibold text-app-ink">
                Reading Display &amp; Colors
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

            {/* Page Theme */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Page Theme</p>
              <div className="grid grid-cols-2 gap-1.5">
                {PAGE_THEME_OPTIONS.map((t) => {
                  const active = (prefs.pageTheme || 'parchment') === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        onUpdatePrefs({
                          pageTheme: t.id,
                          theme: t.isDark ? 'dark' : 'light',
                        })
                      }
                      className={`min-h-[44px] px-3 py-2 rounded-md border text-left flex items-center gap-2 cursor-pointer ${
                        active
                          ? 'border-app-accent bg-app-accent-soft text-app-ink'
                          : 'border-app-hairline text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-stone-400/60 shrink-0"
                        style={{ backgroundColor: t.swatchBg }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-medium truncate">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accent Color */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Accent Color</p>
              <div className="grid grid-cols-4 gap-1.5">
                {ACCENT_COLOR_OPTIONS.map((a) => {
                  const active = (prefs.accentColor || 'tekhelet') === a.id;
                  const swatch = prefs.theme === 'dark' ? a.dark.main : a.light.main;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => onUpdatePrefs({ accentColor: a.id })}
                      className={`min-h-[48px] px-2 py-2 rounded-md border flex flex-col items-center justify-center gap-1 cursor-pointer ${
                        active
                          ? 'border-app-accent bg-app-accent-soft text-app-ink'
                          : 'border-app-hairline text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/15"
                        style={{ backgroundColor: swatch }}
                        aria-hidden="true"
                      />
                      <span className="text-[11px] font-medium">{a.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Language Mode */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">Text Language</p>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-app-surface">
                {displayModes.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onUpdatePrefs({ displayMode: mode.id })}
                    className={`min-h-[40px] rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      prefs.displayMode === mode.id
                        ? 'bg-app-elevated text-app-ink shadow-xs'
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
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                Hebrew Font ({HEBREW_FONT_OPTIONS.length})
              </p>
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
                          ? 'border-app-accent bg-app-accent-soft text-app-ink'
                          : 'border-app-hairline text-stone-600 dark:text-stone-300'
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
              <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                English Font ({ENGLISH_FONT_OPTIONS.length})
              </p>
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
                          ? 'border-app-accent bg-app-accent-soft text-app-ink font-semibold'
                          : 'border-app-hairline text-stone-600 dark:text-stone-300'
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
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-app-surface">
                {LINE_SPACING_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdatePrefs({ lineSpacing: opt.id })}
                    className={`min-h-[40px] rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      (prefs.lineSpacing || 'comfortable') === opt.id
                        ? 'bg-app-elevated text-app-ink shadow-xs'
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
              <span className="text-sm text-app-ink">Text Size</span>
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePrefs({ fontSizeStep: Math.max(-2, prefs.fontSizeStep - 1) })
                  }
                  disabled={prefs.fontSizeStep <= -2}
                  className="min-h-[44px] min-w-[52px] rounded-md border border-app-hairline text-sm font-medium text-app-ink disabled:opacity-35 cursor-pointer"
                >
                  A-
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePrefs({ fontSizeStep: Math.min(3, prefs.fontSizeStep + 1) })
                  }
                  disabled={prefs.fontSizeStep >= 3}
                  className="min-h-[44px] min-w-[52px] rounded-md border border-app-hairline text-sm font-medium text-app-ink disabled:opacity-35 cursor-pointer"
                >
                  A+
                </button>
              </div>
            </div>

            {/* Toggles */}
            <div className="space-y-3 pt-1">
              <button
                type="button"
                onClick={() => onUpdatePrefs({ showCommentary: !prefs.showCommentary })}
                className="w-full min-h-[44px] px-4 rounded-md border border-app-hairline flex items-center justify-between text-sm text-app-ink cursor-pointer"
              >
                <span>Show Commentary</span>
                <span className="text-xs font-medium text-app-accent">
                  {prefs.showCommentary ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onUpdatePrefs({ focusMode: !prefs.focusMode });
                  setMobileSettingsOpen(false);
                }}
                className="w-full min-h-[44px] px-4 rounded-md border border-app-hairline flex items-center justify-between text-sm text-app-ink cursor-pointer"
              >
                <span>Distraction-Free Focus Mode</span>
                <span className="text-xs font-medium text-app-accent">
                  {prefs.focusMode ? 'On' : 'Off'}
                </span>
              </button>

              {onOpenSearchModal && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileSettingsOpen(false);
                    onOpenSearchModal('search');
                  }}
                  className="w-full min-h-[44px] px-4 rounded-md border border-app-hairline flex items-center justify-between text-sm text-app-ink cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Search className="w-4 h-4 text-app-accent" />
                    <span>Search Text, Glossary &amp; Shiurim</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-stone-400" />
                </button>
              )}

              {onOpenFeedback && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileSettingsOpen(false);
                    onOpenFeedback();
                  }}
                  className="w-full min-h-[44px] px-4 rounded-md border border-app-hairline flex items-center justify-between text-sm text-app-ink cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-app-accent" />
                    <span>Send Feedback</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-stone-400" />
                </button>
              )}
            </div>

            {/* Quick Chapter Actions (Share & Download PDF) */}
            {chapterData && (
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-app-hairline">
                <button
                  type="button"
                  onClick={() => {
                    const p = buildChapterSharePayload();
                    setMobileSettingsOpen(false);
                    if (p) onShare(p);
                  }}
                  className="min-h-[44px] px-3 rounded-md border border-app-hairline text-xs font-medium text-app-ink inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share Chapter</span>
                </button>
                {onDownloadPdf && (
                  <button
                    type="button"
                    disabled={exportingPdf}
                    onClick={() => {
                      setMobileSettingsOpen(false);
                      onDownloadPdf();
                    }}
                    className="min-h-[44px] px-3 rounded-md bg-app-accent text-xs font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-45 active:scale-[0.98] transition-transform cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{exportingPdf ? 'Exporting...' : 'Download PDF'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Reading Canvas */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-4 sm:px-10 pt-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:py-12 md:pb-16"
        onScroll={handleContainerScroll}
        onTouchStart={handleReaderTouchStart}
        onTouchEnd={handleReaderTouchEnd}
      >
        <article
          className={`mx-auto transition-[max-width] duration-200 ${
            isSideBySide ? 'max-w-5xl' : 'max-w-[740px]'
          }`}
        >
          {/* Editorial Chapter Heading & Follow-Along Navigator */}
          <header className="pb-7 sm:pb-8 border-b border-app-hairline">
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
                <h1 className="mt-2 font-editorial text-2xl sm:text-4xl font-semibold text-app-ink tracking-tight text-balance">
                  {tractate?.name ?? currentSlug} · Chapter {currentChapter}
                </h1>
              </div>

              <div className="text-left sm:text-right">
                <p
                  dir="rtl"
                  className="font-hebrew text-2xl sm:text-3xl font-medium text-app-ink"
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
                    <span className="font-medium text-app-ink tabular-nums">
                      {chapterStudiedStats.studied} of {chapterStudiedStats.total} studied
                    </span>
                    <div className="w-24 sm:w-32 h-1.5 rounded-full bg-app-surface overflow-hidden">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${chapterStudiedStats.percent}%`,
                          backgroundColor: 'var(--app-accent)',
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        const p = buildChapterSharePayload();
                        if (p) onShare(p);
                      }}
                      className="inline-flex items-center gap-1 hover:text-app-ink transition-colors cursor-pointer"
                      title="Share chapter link, text, or quote card"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Share Ch.</span>
                    </button>
                    <span className="text-stone-300 dark:text-stone-700" aria-hidden="true">
                      |
                    </span>
                    <button
                      type="button"
                      disabled={!prevChapterRef}
                      onClick={() =>
                        prevChapterRef &&
                        onNavigateChapter(prevChapterRef.slug, prevChapterRef.chapter, 1)
                      }
                      className="inline-flex items-center gap-1 hover:text-app-ink disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-default"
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
                      className="inline-flex items-center gap-1 hover:text-app-ink disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-default"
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

                {/* Numbered Mishnah Quick-Jump Strip (Single-row horizontal swipe on mobile, wrapped on desktop) */}
                <div
                  role="navigation"
                  aria-label="Jump to Mishnah in chapter"
                  data-no-swipe="true"
                  className="flex items-center gap-1.5 flex-nowrap overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap pt-1"
                >
                  <span className="text-[11px] text-stone-500 dark:text-stone-400 mr-1 shrink-0">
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
                        className={`min-w-[40px] h-10 sm:min-w-[32px] sm:h-8 px-2.5 sm:px-2 rounded-md text-xs tabular-nums font-medium transition-colors active:scale-95 inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
                          isCurrent
                            ? 'bg-app-accent'
                            : isStudied
                            ? 'bg-app-accent-soft text-app-accent border border-app-accent-soft'
                            : 'bg-app-surface text-app-secondary border border-app-hairline hover:border-stone-400 dark:hover:border-stone-600'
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
            <div className="divide-y divide-stone-200/80 dark:divide-stone-800/80">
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
                const relatedStories = getStoriesForMishnah(
                  currentSlug,
                  currentChapter,
                  m.number
                );
                const glossaryTerms = findGlossaryTermsInText(m.he, m.en, 4);
                const activeGlossaryId = activeGlossaryByMishnah[m.number] ?? null;
                const activeGlossaryEntry = activeGlossaryId
                  ? glossaryTerms.find((g) => g.id === activeGlossaryId) ?? null
                  : null;

                return (
                  <section
                    key={m.number}
                    id={`mishnah-${m.number}`}
                    data-mishnah-num={m.number}
                    className={`scroll-mt-24 py-9 sm:py-12 print-break-avoid transition-colors ${
                      fullHighlight
                        ? 'px-4 sm:px-6 -mx-4 sm:-mx-6 rounded-lg bg-amber-100/45 dark:bg-amber-900/15'
                        : isKeyboardFocused
                        ? 'px-4 sm:px-6 -mx-4 sm:-mx-6 rounded-lg bg-app-accent-soft'
                        : ''
                    } ${
                      isKeyboardFocused ? 'border border-app-accent-soft' : ''
                    }`}
                  >
                    {/* Clear Mishnah Anchor & Action Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-5 sm:mb-6">
                      <div className="flex items-center gap-2.5 text-xs text-stone-500 dark:text-stone-400">
                        <span className="font-semibold text-sm text-app-accent tabular-nums">
                          Mishnah {m.number}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-hebrew text-base text-app-ink">
                          משנה {numberToHebrew(m.number)}
                        </span>
                      </div>

                      <div className="no-print flex items-center gap-0.5 sm:gap-1.5">
                        {/* Explicit, Easy-to-Understand Mark Studied Button */}
                        <button
                          type="button"
                          onClick={() => onToggleStudied(mId)}
                          className={`min-h-[44px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition-colors active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                            isStudied
                              ? 'border-app-accent-soft bg-app-accent-soft text-app-accent'
                              : 'border-app-hairline text-app-secondary hover:border-app-accent hover:text-app-ink'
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
                          className={`min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-md flex items-center justify-center transition-colors active:scale-95 cursor-pointer ${
                            noteOpen || savedNote.trim()
                              ? 'text-app-accent bg-app-accent-soft'
                              : 'text-stone-400 hover:text-app-ink'
                          }`}
                          aria-label={noteOpen ? 'Close study note' : 'Add or edit study note'}
                          title={savedNote.trim() ? 'Edit study note' : 'Add study note (autosaves)'}
                        >
                          <FileText className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleFullMishnahHighlight(m)}
                          className={`min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-md flex items-center justify-center transition-colors active:scale-95 cursor-pointer ${
                            fullHighlight || mishnahHighlights.length > 0
                              ? 'text-amber-700 dark:text-amber-400 bg-amber-200/50 dark:bg-amber-900/30'
                              : 'text-stone-400 hover:text-app-ink'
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
                          className={`min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-md flex items-center justify-center transition-colors active:scale-95 cursor-pointer ${
                            isFav
                              ? 'text-app-accent'
                              : 'text-stone-400 hover:text-app-ink'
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
                          onClick={() => onShare(buildMishnahSharePayload(m))}
                          className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-md flex items-center justify-center text-stone-400 hover:text-app-ink transition-colors active:scale-95 cursor-pointer"
                          aria-label="Share Mishnah"
                          title="Share text, link, or quote card"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy(m)}
                          className="hidden sm:inline-flex p-1.5 rounded-md text-stone-400 hover:text-app-ink transition-colors cursor-pointer"
                          aria-label="Copy Mishnah text"
                          title={copiedId === mId ? 'Copied' : 'Copy text'}
                        >
                          {copiedId === mId ? (
                            <Check className="w-4 h-4 text-app-accent" />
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
                              className={`font-reader-en ${enSizeClass} text-app-secondary select-text`}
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
                          <div className="order-1 md:order-2 md:border-l md:border-app-hairline md:pl-10">
                            <p
                              dir="rtl"
                              onMouseUp={() => handleTextSelection(m.number, 'he')}
                              onTouchEnd={() => handleTextSelection(m.number, 'he')}
                              className={`font-hebrew ${heSizeClass} text-app-ink text-right select-text`}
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
                            className={`font-hebrew ${heSizeClass} text-app-ink text-right select-text`}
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
                                ? 'mt-5 sm:mt-6 pt-5 sm:pt-6 border-t border-app-hairline'
                                : ''
                            }
                          >
                            <p
                              onMouseUp={() => handleTextSelection(m.number, 'en')}
                              onTouchEnd={() => handleTextSelection(m.number, 'en')}
                              className={`font-reader-en ${enSizeClass} text-app-secondary select-text`}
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

                    {/* Quiet Inline Key Terms (Glossary Lookup) */}
                    {glossaryTerms.length > 0 && (
                      <div className="no-print mt-4 space-y-2">
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
                          <span>Key terms:</span>
                          {glossaryTerms.map((term, idx) => {
                            const isOpen = activeGlossaryId === term.id;
                            return (
                              <React.Fragment key={term.id}>
                                {idx > 0 && (
                                  <span aria-hidden="true" className="text-stone-300 dark:text-stone-700">
                                    ·
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveGlossaryByMishnah((prev) => ({
                                      ...prev,
                                      [m.number]: prev[m.number] === term.id ? null : term.id,
                                    }))
                                  }
                                  className={`underline decoration-dotted underline-offset-4 transition-colors cursor-pointer ${
                                    isOpen
                                      ? 'text-app-accent font-medium decoration-solid'
                                      : 'text-app-secondary hover:text-app-accent'
                                  }`}
                                >
                                  {term.term}
                                </button>
                              </React.Fragment>
                            );
                          })}
                        </div>

                        {activeGlossaryEntry && (
                          <div className="p-3.5 rounded-md bg-app-surface border border-app-hairline space-y-1.5 text-xs">
                            <div className="flex items-baseline justify-between gap-2">
                              <div className="flex items-baseline gap-2">
                                <span className="font-semibold text-app-ink">
                                  {activeGlossaryEntry.term}
                                </span>
                                <span dir="rtl" className="font-hebrew text-sm text-app-accent">
                                  {activeGlossaryEntry.hebrew}
                                </span>
                                <span className="text-stone-400" aria-hidden="true">·</span>
                                <span className="text-stone-500 dark:text-stone-400">
                                  {activeGlossaryEntry.category}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveGlossaryByMishnah((prev) => ({
                                    ...prev,
                                    [m.number]: null,
                                  }))
                                }
                                className="text-stone-400 hover:text-app-ink cursor-pointer"
                                aria-label="Close definition"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <p className="text-app-secondary leading-relaxed">
                              {activeGlossaryEntry.definition}
                            </p>
                            {onOpenSearchModal && (
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenSearchModal('glossary', activeGlossaryEntry.term)
                                }
                                className="text-[11px] font-medium text-app-accent hover:underline cursor-pointer pt-0.5"
                              >
                                Open full Glossary &amp; Shiurim →
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Inline Autosaved Personal Study Note */}
                    {noteOpen ? (
                      <div className="no-print mt-5 p-4 rounded-md bg-app-surface border border-app-hairline space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-app-ink">
                            Study Note · Mishnah {m.number}
                          </span>
                          <div className="flex items-center gap-3 text-stone-500 dark:text-stone-400">
                            <span>{saveState === 'saving' ? 'Saving…' : 'Auto-saved'}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setOpenNoteEditors((prev) => ({ ...prev, [mId]: false }))
                              }
                              className="text-stone-500 hover:text-app-ink cursor-pointer"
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
                          className="w-full px-3 py-2 text-base sm:text-sm rounded-md bg-app-canvas border border-app-hairline text-app-ink placeholder:text-stone-400 focus:outline-none focus:border-app-accent resize-y leading-relaxed"
                        />
                      </div>
                    ) : savedNote.trim() ? (
                      <button
                        type="button"
                        onClick={() =>
                          setOpenNoteEditors((prev) => ({ ...prev, [mId]: true }))
                        }
                        className="no-print mt-5 w-full text-left px-4 py-3 rounded-md bg-app-surface border border-app-hairline hover:border-app-accent-soft transition-colors cursor-pointer"
                      >
                        <p className="text-[11px] font-medium text-app-accent">Your Note</p>
                        <p className="mt-1 text-xs text-app-secondary line-clamp-2 whitespace-pre-line leading-relaxed">
                          {savedNote}
                        </p>
                      </button>
                    ) : null}

                    {/* Contextual Story of This Mishnah (Chabad.org, Aish.com, OU Torah, Torah.org) */}
                    {relatedStories.length > 0 && (
                      <div className="no-print mt-5 space-y-2">
                        {relatedStories.map((story) => (
                          <button
                            key={story.id}
                            type="button"
                            onClick={() => onOpenStory(story.id)}
                            className="w-full text-left px-4 py-3 rounded-md bg-app-surface border border-app-hairline hover:border-app-accent-soft transition-colors flex items-center justify-between gap-4 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-[11px] font-medium text-app-accent inline-flex items-center gap-1.5">
                                <ScrollText className="w-3.5 h-3.5 shrink-0" />
                                <span>Story · {story.sourceName}</span>
                              </p>
                              <p className="mt-0.5 text-sm font-editorial font-semibold text-app-ink truncate">
                                {story.title}
                              </p>
                            </div>
                            <span className="text-xs font-medium text-app-accent whitespace-nowrap shrink-0">
                              Read Story →
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Commentary, Classic Meforshim & Talmud/Halachah Sources */}
                    <div className="mt-5 sm:mt-6 space-y-3">
                      <div className="no-print flex flex-wrap items-center gap-x-4 gap-y-1">
                        {hasCommentary && !prefs.showCommentary && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedCommentary((prev) => ({
                                ...prev,
                                [m.number]: !prev[m.number],
                              }))
                            }
                            className="min-h-[36px] text-xs font-medium text-app-accent hover:underline cursor-pointer"
                          >
                            {commentaryVisible ? 'Hide Commentary' : 'Show Commentary'}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setOpenResourcesByMishnah((prev) => ({
                              ...prev,
                              [m.number]: !prev[m.number],
                            }))
                          }
                          className="min-h-[36px] text-xs font-medium text-app-secondary hover:text-app-accent hover:underline cursor-pointer"
                        >
                          {openResourcesByMishnah[m.number]
                            ? 'Hide Meforshim & Sources'
                            : 'Meforshim, Talmud & Shiurim'}
                        </button>
                      </div>

                      {hasCommentary && commentaryVisible && (
                        <div className="p-5 sm:p-6 rounded-md bg-app-surface border border-app-hairline space-y-4">
                          <p className="text-xs font-semibold text-app-accent">
                            Explanation &amp; Commentary
                          </p>
                          {m.explanation && (
                            <div className="font-reader-en text-[15px] leading-[1.8] text-app-secondary space-y-2 whitespace-pre-line">
                              {m.explanation}
                            </div>
                          )}
                          {m.bartenuraHe && prefs.displayMode !== 'english' && (
                            <div className="pt-3 border-t border-app-hairline">
                              <p className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-2">
                                Rabbi Ovadia of Bartenura · ר״ע מברטנורא
                              </p>
                              <p
                                dir="rtl"
                                className="font-hebrew text-base leading-relaxed text-app-secondary text-right"
                              >
                                {m.bartenuraHe}
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      {openResourcesByMishnah[m.number] && (
                        <MishnahResourcesPanel
                          slug={currentSlug}
                          tractateName={tractate?.name ?? currentSlug}
                          chapter={currentChapter}
                          mishnah={m}
                          displayMode={prefs.displayMode}
                          onClose={() =>
                            setOpenResourcesByMishnah((prev) => ({
                              ...prev,
                              [m.number]: false,
                            }))
                          }
                        />
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          {/* Seamless Chapter Completion & Cross-Tractate Continuation Footer */}
          {!loading && !error && chapterData && (
            <footer className="no-print mt-8 pt-8 border-t border-app-hairline space-y-6">
              {chapterStudiedStats.unstudiedIds.length > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg bg-app-surface border border-app-hairline">
                  <div className="text-xs text-stone-600 dark:text-stone-400">
                    <span className="font-medium text-app-ink">
                      Finished reading Chapter {currentChapter}?
                    </span>{' '}
                    Mark the remaining {chapterStudiedStats.unstudiedIds.length}{' '}
                    {chapterStudiedStats.unstudiedIds.length === 1 ? 'Mishnah' : 'Mishnayot'} as
                    studied to update your daily goal.
                  </div>
                  <button
                    type="button"
                    onClick={() => onMarkChapterStudied(chapterStudiedStats.unstudiedIds)}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-app-accent transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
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
                  className="min-h-[44px] max-w-[44%] inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-md border border-app-hairline text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800 disabled:opacity-35 transition-colors active:scale-[0.98] cursor-pointer disabled:cursor-default"
                >
                  <ChevronLeft className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {prevChapterRef
                      ? prevChapterRef.isDifferentTractate
                        ? `${prevChapterRef.tractateName} Ch. ${prevChapterRef.chapter}`
                        : `Chapter ${prevChapterRef.chapter}`
                      : 'Start'}
                  </span>
                </button>

                <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums truncate text-center">
                  {currentChapter} / {tractate?.chapters ?? 1}
                </span>

                <button
                  type="button"
                  disabled={!nextChapterRef}
                  onClick={() =>
                    nextChapterRef &&
                    onNavigateChapter(nextChapterRef.slug, nextChapterRef.chapter, 1)
                  }
                  className="min-h-[44px] max-w-[44%] inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-md border border-app-hairline text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800 disabled:opacity-35 transition-colors active:scale-[0.98] cursor-pointer disabled:cursor-default"
                >
                  <span className="truncate">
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
