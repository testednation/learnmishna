import React, { useMemo, useState } from 'react';
import { Bookmark, BookOpen, Download, Flame, Highlighter, Trash2, Check } from 'lucide-react';
import { MISHNAH_ORDERS, TOTAL_MISHNAYOT } from '../services/offlineStore';
import { exportMishnayotToPdf } from '../services/pdfExport';
import type {
  DailyGoalState,
  FavoriteItem,
  HighlightColor,
  HighlightItem,
  MemorialStudySet,
} from '../types/mishnah';
import { numberToHebrew } from '../utils/hebrewUtils';
import { computeStreakMetrics, GOAL_PRESETS } from '../utils/studyGoal';
import { HIGHLIGHT_SWATCHES } from './HighlightedText';

interface FavoritesViewProps {
  favorites: FavoriteItem[];
  highlights: HighlightItem[];
  memorialSets: MemorialStudySet[];
  studiedIds: Set<string>;
  dailyGoal: DailyGoalState;
  onUpdateDailyGoalTarget: (targetPerDay: number) => void;
  onRemoveFavorite: (id: string) => void;
  onUpdateFavoriteNote: (id: string, note: string) => void;
  onRemoveHighlight: (id: string) => void;
  onUpdateHighlightNote: (id: string, note: string) => void;
  onOpenInReader: (slug: string, chapter: number, targetMishnah?: number) => void;
  onOpenMemorialSet: (set: MemorialStudySet) => void;
  onDeleteMemorialSet: (id: string) => void;
}

type SubTab = 'favorites' | 'highlights' | 'memorials' | 'progress';

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  favorites,
  highlights,
  memorialSets,
  studiedIds,
  dailyGoal,
  onUpdateDailyGoalTarget,
  onRemoveFavorite,
  onUpdateFavoriteNote,
  onRemoveHighlight,
  onUpdateHighlightNote,
  onOpenInReader,
  onOpenMemorialSet,
  onDeleteMemorialSet,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('favorites');
  const [colorFilter, setColorFilter] = useState<HighlightColor | 'all'>('all');
  const [exporting, setExporting] = useState(false);

  const streakMetrics = useMemo(() => computeStreakMetrics(dailyGoal), [dailyGoal]);

  const filteredHighlights = useMemo(() => {
    if (colorFilter === 'all') return highlights;
    return highlights.filter((h) => h.color === colorFilter);
  }, [highlights, colorFilter]);

  const handleExportFavoritesPdf = async () => {
    if (favorites.length === 0) return;
    setExporting(true);
    try {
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
          explanation: f.note
            ? `Personal Note: ${f.note}\n\n${f.explanation || ''}`.trim()
            : f.explanation,
        })),
        includeHebrew: true,
        includeEnglish: true,
        includeCommentary: true,
      });
    } finally {
      setExporting(false);
    }
  };

  const handleExportHighlightsPdf = async () => {
    if (filteredHighlights.length === 0) return;
    setExporting(true);
    try {
      await exportMishnayotToPdf({
        filename: 'Seder-Mishnah-Highlights',
        titleEn: 'Highlighted Mishnayot Passages',
        titleHe: 'קטעים מסומנים',
        subtitleEn: `${filteredHighlights.length} Highlighted Passages`,
        entries: filteredHighlights.map((h) => ({
          headingEn: `${h.tractateName} ${h.chapter}:${h.mishnahNumber} · ${
            HIGHLIGHT_SWATCHES[h.color].label
          }`,
          headingHe: `${h.tractateHeName} ${numberToHebrew(h.chapter)}:${numberToHebrew(
            h.mishnahNumber
          )}`,
          he: h.language === 'he' ? h.quote : '',
          en: h.language !== 'he' ? h.quote : '',
          explanation: h.note ? `Personal Note: ${h.note}` : undefined,
        })),
        includeHebrew: true,
        includeEnglish: true,
        includeCommentary: true,
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-10 pt-8 pb-24 sm:py-10 md:pb-12 bg-[#FBF9F5] dark:bg-[#141210]">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="pb-6 border-b border-stone-200 dark:border-stone-800 space-y-4">
          <div>
            <p className="text-xs tracking-wide text-stone-500 dark:text-stone-400">
              Personal Library · Auto-Saved Locally
            </p>
            <h1 className="mt-2 font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1917] dark:text-[#EFECE6]">
              Bookmarks, Highlights &amp; Progress
            </h1>
          </div>

          <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
            <div
              className="inline-flex items-center p-1 rounded-md bg-stone-200/70 dark:bg-stone-800/80"
              role="tablist"
            >
              {(
                [
                  { id: 'favorites', label: `Bookmarks (${favorites.length})` },
                  { id: 'highlights', label: `Highlights (${highlights.length})` },
                  { id: 'memorials', label: `Memorials (${memorialSets.length})` },
                  { id: 'progress', label: 'Progress' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={subTab === tab.id}
                  onClick={() => setSubTab(tab.id)}
                  className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    subTab === tab.id
                      ? 'bg-[#FBF9F5] dark:bg-[#26221E] text-[#1C1917] dark:text-[#EFECE6] shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-[#1C1917] dark:hover:text-[#EFECE6]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Sub-tab 1: Bookmarked Mishnayot */}
        {subTab === 'favorites' && (
          <div className="space-y-6">
            {favorites.length > 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={handleExportFavoritesPdf}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{exporting ? 'Exporting PDF...' : 'Download Bookmarks PDF'}</span>
                </button>
              </div>
            )}

            {favorites.length === 0 ? (
              <div className="py-14 px-5 text-center space-y-3 border border-stone-200/80 dark:border-stone-800 rounded-lg bg-[#F4F0E8]/40 dark:bg-[#1A1715]">
                <Bookmark className="w-7 h-7 mx-auto text-stone-400" />
                <h2 className="font-editorial text-lg font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                  No Bookmarked Mishnayot Yet
                </h2>
                <p className="text-sm text-stone-500 dark:text-stone-400 max-w-md mx-auto">
                  Tap the bookmark icon on any Mishnah while reading or studying a memorial list
                  to keep it here with personal notes.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-stone-200 dark:divide-stone-800">
                {favorites.map((fav) => (
                  <article key={fav.id} className="py-7 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-stone-500 dark:text-stone-400">
                        <span className="font-semibold text-[#1E3A5F] dark:text-[#7DA5D8]">
                          {fav.tractateName} {fav.chapter}:{fav.mishnahNumber}
                        </span>
                        <span className="mx-2" aria-hidden="true">·</span>
                        <span className="font-hebrew text-sm">
                          {fav.tractateHeName} {numberToHebrew(fav.chapter)}:
                          {numberToHebrew(fav.mishnahNumber)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenInReader(fav.sefariaSlug, fav.chapter, fav.mishnahNumber)}
                          className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300/80 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-200/50 dark:hover:bg-stone-800 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Open Chapter</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveFavorite(fav.id)}
                          className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-md flex items-center justify-center text-stone-400 hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
                          aria-label="Remove bookmark"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p
                      dir="rtl"
                      className="font-hebrew text-xl leading-[1.95] text-[#1C1917] dark:text-[#EFECE6] text-right"
                    >
                      {fav.he}
                    </p>
                    <p className="font-editorial text-[15px] leading-[1.75] text-stone-700 dark:text-stone-300">
                      {fav.en}
                    </p>

                    <div className="pt-1">
                      <label className="sr-only" htmlFor={`note-${fav.id}`}>
                        Personal study note
                      </label>
                      <input
                        id={`note-${fav.id}`}
                        type="text"
                        value={fav.note || ''}
                        onChange={(e) => onUpdateFavoriteNote(fav.id, e.target.value)}
                        placeholder="Add a personal study note (auto-saved)..."
                        className="w-full px-3 py-2 text-xs rounded-md bg-[#F4F0E8]/70 dark:bg-[#1C1917] border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A5F] dark:focus:border-[#7DA5D8]"
                      />
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Sub-tab 2: Highlighted Passages */}
        {subTab === 'highlights' && (
          <div className="space-y-6">
            {highlights.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5" role="group" aria-label="Filter by color">
                  {(
                    [
                      { id: 'all', label: 'All Colors' },
                      { id: 'amber', label: 'Amber' },
                      { id: 'sage', label: 'Sage' },
                      { id: 'lapis', label: 'Lapis' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setColorFilter(f.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        colorFilter === f.id
                          ? 'border-[#1E3A5F] dark:border-[#7DA5D8] bg-[#1E3A5F]/10 dark:bg-[#7DA5D8]/15 text-[#1E3A5F] dark:text-[#7DA5D8]'
                          : 'border-stone-300/80 dark:border-stone-700 text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={exporting || filteredHighlights.length === 0}
                  onClick={handleExportHighlightsPdf}
                  className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{exporting ? 'Exporting...' : 'Download Highlights PDF'}</span>
                </button>
              </div>
            )}

            {filteredHighlights.length === 0 ? (
              <div className="py-14 px-5 text-center space-y-3 border border-stone-200/80 dark:border-stone-800 rounded-lg bg-[#F4F0E8]/40 dark:bg-[#1A1715]">
                <Highlighter className="w-7 h-7 mx-auto text-stone-400" />
                <h2 className="font-editorial text-lg font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                  No Highlights Yet
                </h2>
                <p className="text-sm text-stone-500 dark:text-stone-400 max-w-md mx-auto">
                  Select any Hebrew or English words in the Reader to highlight passages in
                  Amber, Sage, or Lapis, or tap the highlighter icon on any Mishnah.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-stone-200 dark:divide-stone-800">
                {filteredHighlights.map((h) => {
                  const swatch = HIGHLIGHT_SWATCHES[h.color] || HIGHLIGHT_SWATCHES.amber;
                  return (
                    <article key={h.id} className="py-6 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${swatch.swatchClass}`}
                            aria-hidden="true"
                          />
                          <span className="font-semibold text-[#1E3A5F] dark:text-[#7DA5D8]">
                            {h.tractateName} {h.chapter}:{h.mishnahNumber}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{swatch.label}</span>
                          <span aria-hidden="true">·</span>
                          <span>{new Date(h.createdAt).toLocaleDateString()}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenInReader(h.sefariaSlug, h.chapter, h.mishnahNumber)}
                            className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300/80 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-200/50 dark:hover:bg-stone-800 cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>View in Reader</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveHighlight(h.id)}
                            className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-md flex items-center justify-center text-stone-400 hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
                            aria-label="Delete highlight"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className={`p-4 rounded-md border ${swatch.borderClass} bg-[#F4F0E8]/50 dark:bg-[#1C1917]`}>
                        <p
                          dir={h.language === 'he' ? 'rtl' : 'ltr'}
                          className={
                            h.language === 'he'
                              ? 'font-hebrew text-xl leading-[1.9] text-right text-[#1C1917] dark:text-[#EFECE6]'
                              : 'font-editorial text-[15px] leading-[1.75] text-stone-800 dark:text-stone-200'
                          }
                        >
                          &ldquo;{h.quote}&rdquo;
                        </p>
                      </div>

                      <input
                        type="text"
                        value={h.note || ''}
                        onChange={(e) => onUpdateHighlightNote(h.id, e.target.value)}
                        placeholder="Add a note on this highlighted passage (auto-saved)..."
                        className="w-full px-3 py-2 text-xs rounded-md bg-[#F4F0E8]/70 dark:bg-[#1C1917] border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A5F] dark:focus:border-[#7DA5D8]"
                      />
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Sub-tab 3: Saved Memorial Study Sets */}
        {subTab === 'memorials' && (
          <div>
            {memorialSets.length === 0 ? (
              <div className="py-14 px-5 text-center space-y-3 border border-stone-200/80 dark:border-stone-800 rounded-lg bg-[#F4F0E8]/40 dark:bg-[#1A1715]">
                <h2 className="font-editorial text-lg font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                  No Saved Memorial Lists
                </h2>
                <p className="text-sm text-stone-500 dark:text-stone-400 max-w-md mx-auto">
                  Generate a study list in the Memorial tab and click &ldquo;Save Study List&rdquo;
                  to keep it ready for Yahrzeit, Shloshim, or daily learning.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-stone-200 dark:divide-stone-800">
                {memorialSets.map((set) => {
                  const done = set.selections.filter((s) => s.studied).length;
                  const total = set.selections.length;
                  return (
                    <div
                      key={set.id}
                      className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-baseline gap-3">
                          <h3 className="font-editorial text-lg font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                            {set.englishName || set.hebrewName}
                          </h3>
                          <span
                            dir="rtl"
                            className="font-hebrew text-lg text-[#1E3A5F] dark:text-[#7DA5D8]"
                          >
                            {set.hebrewName}
                            {set.relation !== 'none' && set.parentHebrewName
                              ? ` ${set.relation === 'ben' ? 'בן' : 'בת'} ${set.parentHebrewName}`
                              : ''}
                          </span>
                        </div>
                        <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                          {done} of {total} Mishnayot studied
                          <span className="mx-2" aria-hidden="true">·</span>
                          Updated {new Date(set.updatedAt).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenMemorialSet(set)}
                          className="min-h-[40px] sm:min-h-0 px-3.5 py-1.5 text-xs font-medium rounded-md bg-[#1E3A5F] dark:bg-[#2C4F7C] text-[#FBF9F5] hover:bg-[#162C49] transition-colors cursor-pointer"
                        >
                          Open Study Sheet
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMemorialSet(set.id)}
                          className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-md flex items-center justify-center text-stone-400 hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
                          aria-label="Delete memorial study set"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Sub-tab 4: Six Orders Study Progress */}
        {subTab === 'progress' && (
          <div className="space-y-6">
            {/* Daily Study Goal & Streak Card */}
            <div className="p-6 rounded-lg border border-stone-200 dark:border-stone-800 bg-[#F4F0E8]/60 dark:bg-[#1C1917] space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] dark:text-[#7DA5D8]">
                    <Flame className="w-3.5 h-3.5" />
                    <span>Daily Study Goal &amp; Streak</span>
                  </div>
                  <p className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1917] dark:text-[#EFECE6] tabular-nums">
                    {streakMetrics.todayCount} / {streakMetrics.target}{' '}
                    <span className="text-base font-normal text-stone-500 dark:text-stone-400">
                      studied today
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-5 text-xs text-stone-600 dark:text-stone-400 tabular-nums">
                  <div>
                    <span className="block text-stone-500 dark:text-stone-400">Current Streak</span>
                    <span className="text-lg font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                      {streakMetrics.currentStreak} {streakMetrics.currentStreak === 1 ? 'day' : 'days'}
                    </span>
                  </div>
                  <div className="h-8 w-px bg-stone-300/80 dark:bg-stone-700" aria-hidden="true" />
                  <div>
                    <span className="block text-stone-500 dark:text-stone-400">Longest Streak</span>
                    <span className="text-lg font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                      {streakMetrics.longestStreak} {streakMetrics.longestStreak === 1 ? 'day' : 'days'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-stone-200/80 dark:border-stone-800">
                <div className="flex items-center gap-1.5">
                  {streakMetrics.last7Days.map((day) => (
                    <div
                      key={`prog-${day.dateKey}`}
                      className="flex flex-col items-center gap-1"
                      title={`${day.dayShort} (${day.dateKey}): ${day.count} / ${streakMetrics.target}`}
                    >
                      <div
                        className={`w-8 h-8 rounded-md border flex items-center justify-center text-xs tabular-nums ${
                          day.met
                            ? 'bg-[#1E3A5F] dark:bg-[#2C4F7C] border-[#1E3A5F] dark:border-[#2C4F7C] text-[#FBF9F5]'
                            : day.isToday
                            ? 'border-[#1E3A5F] dark:border-[#7DA5D8] text-[#1C1917] dark:text-[#EFECE6] bg-[#FBF9F5] dark:bg-[#141210]'
                            : 'border-stone-200 dark:border-stone-800 text-stone-400 dark:text-stone-600'
                        }`}
                      >
                        {day.met ? <Check className="w-3.5 h-3.5" /> : day.count}
                      </div>
                      <span className="text-[10px] text-stone-500 dark:text-stone-400">
                        {day.dayShort.slice(0, 2)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs text-stone-500 dark:text-stone-400 mr-1">
                    Daily goal:
                  </span>
                  {GOAL_PRESETS.map((p) => (
                    <button
                      key={`p-${p.value}`}
                      type="button"
                      onClick={() => onUpdateDailyGoalTarget(p.value)}
                      className={`min-h-[34px] px-2.5 rounded border text-xs font-medium tabular-nums cursor-pointer transition-colors ${
                        dailyGoal.targetPerDay === p.value
                          ? 'bg-[#1E3A5F] dark:bg-[#2C4F7C] border-[#1E3A5F] dark:border-[#2C4F7C] text-[#FBF9F5]'
                          : 'border-stone-300/80 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-200/50 dark:hover:bg-stone-800'
                      }`}
                    >
                      {p.label}/day
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-6 rounded-lg border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-[#181513] flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Overall Mishnah Completion
                </p>
                <p className="mt-1 font-editorial text-3xl font-semibold text-[#1C1917] dark:text-[#EFECE6] tabular-nums">
                  {studiedIds.size}{' '}
                  <span className="text-base font-normal text-stone-500 dark:text-stone-400">
                    / {TOTAL_MISHNAYOT.toLocaleString()} Mishnayot
                  </span>
                </p>
              </div>
              <p className="text-sm font-medium text-[#1E3A5F] dark:text-[#7DA5D8] tabular-nums">
                {((studiedIds.size / Math.max(1, TOTAL_MISHNAYOT)) * 100).toFixed(1)}%
              </p>
            </div>

            <div className="divide-y divide-stone-200 dark:divide-stone-800 border-t border-b border-stone-200 dark:border-stone-800">
              {MISHNAH_ORDERS.map((order) => {
                const orderTotal = order.tractates.reduce(
                  (sum, t) => sum + t.mishnayotCount,
                  0
                );
                let orderStudied = 0;
                for (const t of order.tractates) {
                  const prefix = `${t.sefariaSlug}.`;
                  for (const id of studiedIds) {
                    if (id.startsWith(prefix)) orderStudied++;
                  }
                }
                const pct = orderTotal > 0 ? (orderStudied / orderTotal) * 100 : 0;

                return (
                  <div key={order.id} className="py-4 space-y-2">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-baseline gap-2.5">
                        <span className="text-sm font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                          {order.fullName}
                        </span>
                        <span className="font-hebrew text-base text-stone-500 dark:text-stone-400">
                          {order.heName}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-400 tabular-nums">
                        {orderStudied === orderTotal && orderTotal > 0 && (
                          <Check className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#7DA5D8]" />
                        )}
                        <span>
                          {orderStudied} / {orderTotal}
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                      <div
                        className="h-full bg-[#1E3A5F] dark:bg-[#7DA5D8] transition-all duration-300"
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
