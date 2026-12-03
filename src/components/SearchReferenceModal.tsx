import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, ExternalLink, Headphones, Scale, Search, Sparkles, X } from 'lucide-react';
import {
  MISHNAIC_GLOSSARY,
  NOTABLE_TANNAIM,
  SHIURIM_MEASUREMENTS,
  stripHebrewNiqqud,
  type GlossaryCategory,
  type ShiurMeasurement,
  type TannaEntry,
} from '../data/mishnaicGlossary';
import { AUTHORITATIVE_TORAH_RESOURCES } from '../data/torahResourcesData';
import {
  ALL_TRACTATES,
  getAllOfflineChapters,
  TOTAL_CHAPTERS,
  TRACTATE_BY_SLUG,
} from '../services/offlineStore';
import type { ChapterData } from '../types/mishnah';
import { numberToHebrew } from '../utils/hebrewUtils';

export type SearchReferenceTab = 'search' | 'glossary' | 'shiurim' | 'resources';

interface SearchReferenceModalProps {
  open: boolean;
  initialTab?: SearchReferenceTab;
  initialQuery?: string;
  currentSlug?: string;
  currentChapter?: number;
  onClose: () => void;
  onOpenMishnah: (slug: string, chapter: number, mishnahNumber?: number) => void;
}

interface SearchHit {
  mishnahId: string;
  sefariaSlug: string;
  tractateName: string;
  tractateHeName: string;
  chapter: number;
  mishnahNumber: number;
  he: string;
  en: string;
}

const GLOSSARY_CATEGORIES: Array<'All' | GlossaryCategory> = [
  'All',
  'Halachic Concept',
  'Talmudic Logic',
  'Time & Prayer',
  'Agricultural',
  'Civil & Family',
  'Temple & Purity',
];

const SHIUR_CATEGORIES: Array<'All' | ShiurMeasurement['category']> = [
  'All',
  'Volume',
  'Length',
  'Coins & Weight',
  'Time',
];

const QUICK_SEARCH_PROMPTS = [
  'Shema',
  'Shabbat',
  'world stands',
  'שמע',
  'שלום',
  'Hillel',
];

function truncateText(text: string, maxLen: number): string {
  if (!text) return '';
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen).trimEnd()}…`;
}

export const SearchReferenceModal: React.FC<SearchReferenceModalProps> = ({
  open,
  initialTab = 'search',
  initialQuery = '',
  currentSlug = 'Mishnah_Berakhot',
  currentChapter = 1,
  onClose,
  onOpenMishnah,
}) => {
  const currentTractate = TRACTATE_BY_SLUG[currentSlug];
  const currentTractateName =
    currentTractate?.name ?? currentSlug.replace(/^Mishnah_/, '').replace(/_/g, ' ');
  const [activeTab, setActiveTab] = useState<SearchReferenceTab>(initialTab);
  const [query, setQuery] = useState(initialQuery);
  const [selectedTannaId, setSelectedTannaId] = useState<string | null>(null);
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [glossaryCategory, setGlossaryCategory] = useState<'All' | GlossaryCategory>('All');
  const [shiurCategory, setShiurCategory] = useState<'All' | ShiurMeasurement['category']>('All');

  const [offlineChapters, setOfflineChapters] = useState<ChapterData[]>([]);
  const [loadingIndex, setLoadingIndex] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Sync incoming tab/query when modal opens
  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
    if (initialTab === 'glossary') {
      setGlossaryQuery(initialQuery);
      setGlossaryCategory('All');
    } else if (initialTab === 'search') {
      setQuery(initialQuery);
      setSelectedTannaId(null);
    }
  }, [open, initialTab, initialQuery]);

  // Lazily load all offline chapters whenever modal opens
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoadingIndex(true);
    getAllOfflineChapters()
      .then((chapters) => {
        if (!cancelled) {
          setOfflineChapters(chapters);
          setLoadingIndex(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadingIndex(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  // Focus search input on desktop & close on Escape
  useEffect(() => {
    if (!open) return;
    if (activeTab === 'search' && window.innerWidth >= 640) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, activeTab, onClose]);

  const selectedTanna: TannaEntry | null = useMemo(
    () => NOTABLE_TANNAIM.find((t) => t.id === selectedTannaId) ?? null,
    [selectedTannaId]
  );

  // Pre-compute normalized search text once per index load
  const indexedMishnayot = useMemo(() => {
    return offlineChapters.flatMap((ch) => {
      const tractate = TRACTATE_BY_SLUG[ch.sefariaSlug];
      const tractateName =
        tractate?.name ?? ch.sefariaSlug.replace(/^Mishnah_/, '').replace(/_/g, ' ');
      const tractateHeName = tractate?.heName ?? '';
      return ch.mishnayot.map((m) => ({
        mishnahId: `${ch.sefariaSlug}.${ch.chapter}.${m.number}`,
        sefariaSlug: ch.sefariaSlug,
        tractateName,
        tractateHeName,
        chapter: ch.chapter,
        mishnahNumber: m.number,
        he: m.he,
        en: m.en,
        heNorm: stripHebrewNiqqud(m.he),
        enNorm: m.en.toLowerCase(),
        explNorm: (m.explanation || '').toLowerCase(),
      }));
    });
  }, [offlineChapters]);

  const matchingTractates = useMemo(() => {
    if (selectedTanna) return [];
    const q = query.trim();
    if (q.length < 2) return [];
    const qLower = q.toLowerCase();
    const qHe = stripHebrewNiqqud(q);
    return ALL_TRACTATES.filter(
      (t) =>
        t.name.toLowerCase().includes(qLower) ||
        stripHebrewNiqqud(t.heName).includes(qHe)
    ).slice(0, 6);
  }, [query, selectedTanna]);

  const searchResults = useMemo<{ hits: SearchHit[]; totalCount: number }>(() => {
    const hits: SearchHit[] = [];
    let totalCount = 0;

    if (selectedTanna) {
      const terms = selectedTanna.searchTerms.map((term) =>
        /[\u0590-\u05FF]/.test(term) ? stripHebrewNiqqud(term) : term.toLowerCase()
      );
      for (const item of indexedMishnayot) {
        const matched = terms.some((t) =>
          /[\u0590-\u05FF]/.test(t) ? item.heNorm.includes(t) : item.enNorm.includes(t)
        );
        if (matched) {
          totalCount++;
          if (hits.length < 40) {
            hits.push({
              mishnahId: item.mishnahId,
              sefariaSlug: item.sefariaSlug,
              tractateName: item.tractateName,
              tractateHeName: item.tractateHeName,
              chapter: item.chapter,
              mishnahNumber: item.mishnahNumber,
              he: item.he,
              en: item.en,
            });
          }
        }
      }
      return { hits, totalCount };
    }

    const q = query.trim();
    if (q.length < 2) return { hits: [], totalCount: 0 };

    const isHebrew = /[\u0590-\u05FF]/.test(q);
    const qNorm = isHebrew ? stripHebrewNiqqud(q) : q.toLowerCase();

    for (const item of indexedMishnayot) {
      const matched = isHebrew
        ? item.heNorm.includes(qNorm)
        : item.enNorm.includes(qNorm) || item.explNorm.includes(qNorm);
      if (matched) {
        totalCount++;
        if (hits.length < 40) {
          hits.push({
            mishnahId: item.mishnahId,
            sefariaSlug: item.sefariaSlug,
            tractateName: item.tractateName,
            tractateHeName: item.tractateHeName,
            chapter: item.chapter,
            mishnahNumber: item.mishnahNumber,
            he: item.he,
            en: item.en,
          });
        }
      }
    }

    return { hits, totalCount };
  }, [indexedMishnayot, query, selectedTanna]);

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim();
    const qLower = q.toLowerCase();
    const qHe = stripHebrewNiqqud(q);

    return MISHNAIC_GLOSSARY.filter((entry) => {
      if (glossaryCategory !== 'All' && entry.category !== glossaryCategory) {
        return false;
      }
      if (!q) return true;
      return (
        entry.term.toLowerCase().includes(qLower) ||
        entry.definition.toLowerCase().includes(qLower) ||
        stripHebrewNiqqud(entry.hebrew).includes(qHe) ||
        entry.matchTokens.some((tok) => tok.toLowerCase().includes(qLower))
      );
    });
  }, [glossaryQuery, glossaryCategory]);

  const filteredShiurim = useMemo(() => {
    if (shiurCategory === 'All') return SHIURIM_MEASUREMENTS;
    return SHIURIM_MEASUREMENTS.filter((m) => m.category === shiurCategory);
  }, [shiurCategory]);

  if (!open) return null;

  const handleJump = (slug: string, chapter: number, mishnahNumber = 1) => {
    onOpenMishnah(slug, chapter, mishnahNumber);
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="search-reference-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full sm:max-w-3xl max-h-[90dvh] sm:max-h-[84vh] flex flex-col rounded-t-3xl sm:rounded-xl bg-app-canvas border-t sm:border border-app-hairline shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom)] sm:pb-0">
        {/* Mobile Drag Handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-stone-300 dark:bg-stone-700" />
        </div>

        {/* Header + Mode Tabs */}
        <div className="px-5 sm:px-6 pt-3 sm:pt-4 pb-3 border-b border-app-hairline space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Search className="w-4 h-4 text-app-accent shrink-0" />
              <h2
                id="search-reference-modal-title"
                className="font-editorial text-lg font-semibold text-app-ink truncate"
              >
                Search &amp; Study Reference
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-1.5 flex items-center justify-center rounded-md text-stone-500 hover:text-app-ink hover:bg-stone-200/60 dark:hover:bg-stone-800/70 transition-colors cursor-pointer"
              aria-label="Close search and reference"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            className="inline-flex items-center p-1 rounded-md bg-app-surface border border-app-hairline w-full sm:w-auto overflow-x-auto no-scrollbar"
            role="tablist"
          >
            {(
              [
                { id: 'search', label: 'Text & Sages', icon: Search },
                { id: 'glossary', label: `Glossary (${MISHNAIC_GLOSSARY.length})`, icon: Sparkles },
                { id: 'shiurim', label: 'Shiurim', icon: Scale },
                { id: 'resources', label: 'Torah Sites', icon: Headphones },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 sm:flex-initial min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-app-elevated text-app-ink shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-app-ink'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: FULL-TEXT & TANNA SEARCH */}
        {activeTab === 'search' && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="px-5 sm:px-6 pt-4 pb-3 border-b border-app-hairline space-y-3 shrink-0 bg-app-surface/50">
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    if (selectedTannaId) setSelectedTannaId(null);
                  }}
                  placeholder="Search Hebrew (with or without niqqud), English, or tractate..."
                  className="w-full min-h-[44px] sm:min-h-0 pl-9 pr-10 py-2.5 sm:py-2 text-base sm:text-sm rounded-md bg-app-canvas border border-app-hairline text-app-ink placeholder:text-stone-400 focus:outline-none focus:border-app-accent"
                />
                {(query || selectedTannaId) && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setSelectedTannaId(null);
                      searchInputRef.current?.focus();
                    }}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 p-1 flex items-center justify-center text-stone-400 hover:text-app-ink cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Tannaim (Sages) quick filter row */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                  Filter by Tanna (Sage):
                </p>
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {NOTABLE_TANNAIM.map((tanna) => {
                    const active = selectedTannaId === tanna.id;
                    return (
                      <button
                        key={tanna.id}
                        type="button"
                        onClick={() => {
                          if (active) {
                            setSelectedTannaId(null);
                          } else {
                            setSelectedTannaId(tanna.id);
                            setQuery('');
                          }
                        }}
                        className={`min-h-[36px] sm:min-h-0 px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-app-accent border-transparent font-medium'
                            : 'bg-app-canvas border-app-hairline text-app-secondary hover:border-app-accent'
                        }`}
                      >
                        {tanna.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-5">
              {/* Selected Tanna Biography Header */}
              {selectedTanna && (
                <div className="p-4 rounded-lg bg-app-surface border border-app-hairline space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2.5">
                      <h3 className="font-editorial text-base font-semibold text-app-ink">
                        {selectedTanna.name}
                      </h3>
                      <span dir="rtl" className="font-hebrew text-base text-app-accent">
                        {selectedTanna.hebrew}
                      </span>
                    </div>
                    <span className="text-xs text-stone-500 dark:text-stone-400">
                      {selectedTanna.era}
                    </span>
                  </div>
                  <p className="text-xs text-app-secondary leading-relaxed">
                    {selectedTanna.bio}
                  </p>
                </div>
              )}

              {/* Empty Prompt State */}
              {!selectedTanna && query.trim().length < 2 ? (
                <div className="space-y-5 py-2">
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                      Try searching for a phrase or concept
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {QUICK_SEARCH_PROMPTS.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setQuery(term)}
                          className="min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs rounded-md bg-app-surface border border-app-hairline text-app-ink hover:border-app-accent transition-colors cursor-pointer"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-app-hairline space-y-2.5">
                    <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                      Notable Tannaim in the Mishnah
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {NOTABLE_TANNAIM.slice(0, 6).map((tanna) => (
                        <button
                          key={tanna.id}
                          type="button"
                          onClick={() => setSelectedTannaId(tanna.id)}
                          className="p-3 rounded-lg bg-app-surface border border-app-hairline hover:border-app-accent text-left transition-colors cursor-pointer space-y-1"
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-sm font-medium text-app-ink">
                              {tanna.name}
                            </span>
                            <span dir="rtl" className="font-hebrew text-sm text-app-accent">
                              {tanna.hebrew}
                            </span>
                          </div>
                          <p className="text-xs text-stone-500 dark:text-stone-400 line-clamp-2">
                            {tanna.bio}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Matching Tractates Quick Jump */}
                  {matchingTractates.length > 0 && (
                    <section className="space-y-2">
                      <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                        Tractates
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {matchingTractates.map((t) => (
                          <button
                            key={t.sefariaSlug}
                            type="button"
                            onClick={() => handleJump(t.sefariaSlug, 1, 1)}
                            className="min-h-[44px] sm:min-h-0 px-3 py-2 rounded-md bg-app-surface border border-app-hairline hover:border-app-accent flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <span className="text-xs font-semibold text-app-ink block truncate">
                                {t.name}
                              </span>
                              <span className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                                {t.chapters} ch
                              </span>
                            </div>
                            <span dir="rtl" className="font-hebrew text-sm text-app-accent shrink-0">
                              {t.heName}
                            </span>
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Full-Text Mishnah Matches */}
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                      <span className="tabular-nums">
                        {loadingIndex
                          ? 'Indexing offline library...'
                          : searchResults.totalCount === 0
                          ? 'No matching Mishnayot found in offline library'
                          : searchResults.totalCount > 40
                          ? `Showing first 40 of ${searchResults.totalCount} matching Mishnayot`
                          : `${searchResults.totalCount} matching ${
                              searchResults.totalCount === 1 ? 'Mishnah' : 'Mishnayot'
                            }`}
                      </span>
                    </div>

                    {searchResults.hits.length > 0 && (
                      <div className="divide-y divide-stone-200/80 dark:divide-stone-800 border-t border-b border-app-hairline">
                        {searchResults.hits.map((hit) => (
                          <button
                            key={hit.mishnahId}
                            type="button"
                            onClick={() =>
                              handleJump(hit.sefariaSlug, hit.chapter, hit.mishnahNumber)
                            }
                            className="w-full py-3.5 px-1 text-left hover:bg-app-surface/70 transition-colors cursor-pointer space-y-1.5 group"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="text-xs text-stone-500 dark:text-stone-400 flex items-baseline gap-2">
                                <span className="font-semibold text-app-accent tabular-nums">
                                  {hit.tractateName} {hit.chapter}:{hit.mishnahNumber}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span dir="rtl" className="font-hebrew text-sm">
                                  {hit.tractateHeName} {numberToHebrew(hit.chapter)}:
                                  {numberToHebrew(hit.mishnahNumber)}
                                </span>
                              </div>
                              <span className="inline-flex items-center gap-1 text-xs text-stone-400 group-hover:text-app-accent transition-colors shrink-0">
                                <BookOpen className="w-3.5 h-3.5" />
                                <ArrowRight className="w-3 h-3" />
                              </span>
                            </div>
                            <p
                              dir="rtl"
                              className="font-hebrew text-base leading-relaxed text-app-ink text-right"
                            >
                              {truncateText(hit.he, 150)}
                            </p>
                            <p className="font-editorial text-xs leading-relaxed text-app-secondary">
                              {truncateText(hit.en, 180)}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </section>
                </>
              )}
            </div>

            <div className="px-5 sm:px-6 py-2.5 border-t border-app-hairline bg-app-surface/60 text-[11px] text-stone-500 dark:text-stone-400 flex items-center justify-between gap-3 shrink-0">
              <span className="tabular-nums">
                {offlineChapters.length} of {TOTAL_CHAPTERS} chapters indexed offline (
                {indexedMishnayot.length.toLocaleString()} Mishnayot)
              </span>
              <span className="hidden sm:inline">Download more chapters in Offline tab</span>
            </div>
          </div>
        )}

        {/* TAB 2: MISHNAIC GLOSSARY */}
        {activeTab === 'glossary' && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="px-5 sm:px-6 pt-4 pb-3 border-b border-app-hairline space-y-3 shrink-0 bg-app-surface/50">
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={glossaryQuery}
                  onChange={(e) => setGlossaryQuery(e.target.value)}
                  placeholder="Filter terms (e.g. Terumah, Chazakah, Kal VaChomer, קנין)..."
                  className="w-full min-h-[44px] sm:min-h-0 pl-9 pr-9 py-2.5 sm:py-2 text-base sm:text-sm rounded-md bg-app-canvas border border-app-hairline text-app-ink placeholder:text-stone-400 focus:outline-none focus:border-app-accent"
                />
                {glossaryQuery && (
                  <button
                    type="button"
                    onClick={() => setGlossaryQuery('')}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 p-1 flex items-center justify-center text-stone-400 hover:text-app-ink cursor-pointer"
                    aria-label="Clear glossary filter"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {GLOSSARY_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setGlossaryCategory(cat)}
                    className={`min-h-[36px] sm:min-h-0 px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      glossaryCategory === cat
                        ? 'bg-app-accent border-transparent font-medium'
                        : 'bg-app-canvas border-app-hairline text-app-secondary hover:border-app-accent'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-2">
              {filteredGlossary.length === 0 ? (
                <p className="py-10 text-sm text-center text-stone-500 dark:text-stone-400">
                  No glossary terms match &ldquo;{glossaryQuery}&rdquo;.
                </p>
              ) : (
                <div className="divide-y divide-stone-200/80 dark:divide-stone-800">
                  {filteredGlossary.map((entry) => (
                    <div key={entry.id} className="py-4 space-y-1.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-2.5">
                          <h3 className="font-editorial text-base font-semibold text-app-ink">
                            {entry.term}
                          </h3>
                          <span dir="rtl" className="font-hebrew text-base text-app-accent">
                            {entry.hebrew}
                          </span>
                        </div>
                        <span className="text-[11px] text-stone-500 dark:text-stone-400">
                          {entry.category}
                        </span>
                      </div>
                      <p className="text-sm text-app-secondary leading-relaxed">
                        {entry.definition}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: SHIURIM (HALACHIC MEASUREMENTS) */}
        {activeTab === 'shiurim' && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="px-5 sm:px-6 py-3 border-b border-app-hairline bg-app-surface/50 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {SHIUR_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setShiurCategory(cat)}
                  className={`min-h-[36px] sm:min-h-0 px-3 py-1 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    shiurCategory === cat
                      ? 'bg-app-accent border-transparent font-medium'
                      : 'bg-app-canvas border-app-hairline text-app-secondary hover:border-app-accent'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
              <div className="divide-y divide-stone-200/80 dark:divide-stone-800 border-t border-b border-app-hairline">
                {filteredShiurim.map((item) => (
                  <div
                    key={item.id}
                    className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-4 items-baseline"
                  >
                    <div className="sm:col-span-4 flex items-baseline justify-between sm:block gap-2">
                      <span className="text-sm font-semibold text-app-ink block">
                        {item.name}
                      </span>
                      <span dir="rtl" className="font-hebrew text-sm text-app-accent">
                        {item.hebrew}
                      </span>
                    </div>
                    <div className="sm:col-span-3 text-xs text-app-secondary">
                      <span className="sm:hidden text-stone-400 mr-1.5">Ratio:</span>
                      {item.mishnaicRatio}
                    </div>
                    <div className="sm:col-span-2 text-xs font-medium text-app-ink tabular-nums">
                      <span className="sm:hidden font-normal text-stone-400 mr-1.5">Modern:</span>
                      {item.modernEquivalent}
                    </div>
                    <div className="sm:col-span-3 text-xs text-stone-500 dark:text-stone-400">
                      {item.commonUse}
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                Ranges reflect traditional halachic opinions (typically Rav Chaim Naeh on the lower
                end and Chazon Ish on the upper end). Consult a competent rabbinic authority for
                practical halachah.
              </p>
            </div>
          </div>
        )}

        {/* TAB 4: AUTHORITATIVE TORAH RESOURCES */}
        {activeTab === 'resources' && (
          <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
            <div className="pb-2 border-b border-app-hairline">
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Direct shiurim, classical print scans &amp; cross-references for{' '}
                <span className="font-semibold text-app-ink tabular-nums">
                  {currentTractateName} · Chapter {currentChapter}
                </span>
              </p>
            </div>

            <div className="divide-y divide-stone-200/80 dark:divide-stone-800">
              {AUTHORITATIVE_TORAH_RESOURCES.map((res) => (
                <div
                  key={res.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-mono text-stone-400 tabular-nums">
                        {String(res.orderNumber).padStart(2, '0')}.
                      </span>
                      <span className="text-sm font-semibold text-app-ink">{res.name}</span>
                      {res.hebrewName && (
                        <span dir="rtl" className="font-hebrew text-sm text-app-accent">
                          {res.hebrewName}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-500 dark:text-stone-400">{res.highlights}</p>
                  </div>

                  <a
                    href={res.buildChapterUrl(currentSlug, currentTractateName, currentChapter)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded-md border border-app-hairline bg-app-surface hover:border-app-accent text-xs font-medium text-app-ink inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3.5 h-3.5 text-app-accent" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
