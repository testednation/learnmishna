import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, ExternalLink, Headphones, Link2, Loader2, X } from 'lucide-react';
import { AUTHORITATIVE_TORAH_RESOURCES } from '../data/torahResourcesData';
import {
  fetchCrossReferencePreview,
  fetchCrossReferencesForMishnah,
  fetchMefareshForMishnah,
  MEFORSHIM_CATALOG,
  type CrossRefGroup,
  type CrossReferenceItem,
  type CrossReferencePreview,
  type MefareshId,
  type MefareshTextResult,
} from '../services/torahResources';
import type { DisplayMode, MishnahItem } from '../types/mishnah';

type PanelTab = 'meforshim' | 'links' | 'portals';

interface MishnahResourcesPanelProps {
  slug: string;
  tractateName: string;
  chapter: number;
  mishnah: MishnahItem;
  displayMode: DisplayMode;
  onClose: () => void;
}

export const MishnahResourcesPanel: React.FC<MishnahResourcesPanelProps> = ({
  slug,
  tractateName,
  chapter,
  mishnah,
  displayMode,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<PanelTab>('meforshim');
  const [selectedMefaresh, setSelectedMefaresh] = useState<MefareshId>('bartenura');
  const [mefareshCache, setMefareshCache] = useState<Record<string, MefareshTextResult>>({});
  const [mefareshLoading, setMefareshLoading] = useState(false);
  const [mefareshError, setMefareshError] = useState<string | null>(null);

  const [crossRefs, setCrossRefs] = useState<CrossReferenceItem[] | null>(null);
  const [linksLoading, setLinksLoading] = useState(false);
  const [linksError, setLinksError] = useState<string | null>(null);

  const [expandedRefId, setExpandedRefId] = useState<string | null>(null);
  const [previewCache, setPreviewCache] = useState<Record<string, CrossReferencePreview>>({});
  const [previewLoadingId, setPreviewLoadingId] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  // Load selected Mefaresh commentary lazily
  useEffect(() => {
    if (activeTab !== 'meforshim') return;
    const cacheKey = `${selectedMefaresh}:${slug}.${chapter}.${mishnah.number}`;
    if (mefareshCache[cacheKey]) {
      setMefareshError(null);
      return;
    }

    let cancelled = false;
    setMefareshLoading(true);
    setMefareshError(null);

    fetchMefareshForMishnah(selectedMefaresh, slug, chapter, mishnah.number)
      .then((res) => {
        if (!cancelled) {
          setMefareshCache((prev) => ({ ...prev, [cacheKey]: res }));
          setMefareshLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          // Graceful offline fallback if Bartenura Hebrew is already bundled on the Mishnah
          const fallbackBartenura = mishnah.bartenuraHe;
          if (selectedMefaresh === 'bartenura' && fallbackBartenura) {
            setMefareshCache((prev) => ({
              ...prev,
              [cacheKey]: {
                key: cacheKey,
                mefareshId: 'bartenura',
                ref: `Bartenura on ${tractateName} ${chapter}:${mishnah.number}`,
                he: [fallbackBartenura],
                en: [],
                fetchedAt: Date.now(),
              },
            }));
            setMefareshError(null);
          } else {
            setMefareshError(
              err instanceof Error ? err.message : 'Unable to load commentary right now.'
            );
          }
          setMefareshLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeTab,
    selectedMefaresh,
    slug,
    chapter,
    mishnah.number,
    mishnah.bartenuraHe,
    tractateName,
    mefareshCache,
  ]);

  // Load Sefaria Talmud / Halachah / Tanakh cross-references when Links tab opens
  useEffect(() => {
    if (activeTab !== 'links' || crossRefs !== null) return;
    let cancelled = false;
    setLinksLoading(true);
    setLinksError(null);

    fetchCrossReferencesForMishnah(slug, chapter, mishnah.number)
      .then((items) => {
        if (!cancelled) {
          setCrossRefs(items);
          setLinksLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLinksError(
            err instanceof Error ? err.message : 'Unable to load cross-references right now.'
          );
          setLinksLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeTab, crossRefs, slug, chapter, mishnah.number]);

  const groupedLinks = useMemo(() => {
    if (!crossRefs) return [];
    const map = new Map<CrossRefGroup, CrossReferenceItem[]>();
    for (const item of crossRefs) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return Array.from(map.entries());
  }, [crossRefs]);

  const handleTogglePreview = async (item: CrossReferenceItem) => {
    if (expandedRefId === item.id) {
      setExpandedRefId(null);
      setPreviewError(null);
      return;
    }
    setExpandedRefId(item.id);
    setPreviewError(null);
    if (previewCache[item.ref]) return;

    setPreviewLoadingId(item.id);
    try {
      const preview = await fetchCrossReferencePreview(item.ref);
      setPreviewCache((prev) => ({ ...prev, [item.ref]: preview }));
    } catch (err) {
      setPreviewError(err instanceof Error ? err.message : 'Unable to load passage preview.');
    } finally {
      setPreviewLoadingId(null);
    }
  };

  const activeMefareshMeta = MEFORSHIM_CATALOG.find((m) => m.id === selectedMefaresh);
  const activeMefareshData =
    mefareshCache[`${selectedMefaresh}:${slug}.${chapter}.${mishnah.number}`];

  return (
    <div className="no-print mt-4 rounded-md bg-app-surface border border-app-hairline overflow-hidden">
      {/* Panel Top Bar */}
      <div className="px-4 py-2.5 border-b border-app-hairline flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex items-center p-0.5 rounded-md bg-app-canvas border border-app-hairline max-w-full overflow-x-auto no-scrollbar"
          role="tablist"
          aria-label="Mishnah study resources"
        >
          {(
            [
              { id: 'meforshim', label: 'Classic Meforshim', icon: BookOpen },
              { id: 'links', label: 'Talmud & Halachah', icon: Link2 },
              { id: 'portals', label: 'Shiurim & Sites', icon: Headphones },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[36px] sm:min-h-0 px-2.5 py-1 text-xs font-medium rounded inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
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

        <button
          type="button"
          onClick={onClose}
          className="min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 p-1 flex items-center justify-center text-stone-400 hover:text-app-ink cursor-pointer"
          aria-label="Close Meforshim and sources panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* TAB 1: CLASSIC MEFORSHIM */}
      {activeTab === 'meforshim' && (
        <div className="p-4 sm:p-5 space-y-4">
          {/* Commentary Selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {MEFORSHIM_CATALOG.map((m) => {
              const active = selectedMefaresh === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMefaresh(m.id)}
                  className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-app-accent border-transparent font-medium'
                      : 'bg-app-canvas border-app-hairline text-app-secondary hover:border-app-accent'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          {activeMefareshMeta && (
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-stone-500 dark:text-stone-400 pb-2 border-b border-app-hairline">
              <span>{activeMefareshMeta.authorEra}</span>
              <span dir="rtl" className="font-hebrew text-sm text-app-accent">
                {activeMefareshMeta.hebrewLabel}
              </span>
            </div>
          )}

          {mefareshLoading ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-stone-500 dark:text-stone-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading {activeMefareshMeta?.label}…</span>
            </div>
          ) : mefareshError ? (
            <p className="py-3 text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
              {mefareshError}
            </p>
          ) : activeMefareshData &&
            (activeMefareshData.he.length > 0 || activeMefareshData.en.length > 0) ? (
            <div className="space-y-4">
              {displayMode !== 'english' && activeMefareshData.he.length > 0 && (
                <div className="space-y-2.5">
                  {activeMefareshData.he.map((para, idx) => (
                    <p
                      key={`he-${idx}`}
                      dir="rtl"
                      className="font-hebrew text-base sm:text-lg leading-[1.85] text-app-ink text-right"
                    >
                      {para}
                    </p>
                  ))}
                </div>
              )}

              {displayMode !== 'hebrew' && activeMefareshData.en.length > 0 && (
                <div
                  className={
                    displayMode === 'bilingual' && activeMefareshData.he.length > 0
                      ? 'pt-3 border-t border-app-hairline space-y-2.5'
                      : 'space-y-2.5'
                  }
                >
                  {activeMefareshData.en.map((para, idx) => (
                    <p
                      key={`en-${idx}`}
                      className="font-reader-en text-sm leading-[1.75] text-app-secondary"
                    >
                      {para}
                    </p>
                  ))}
                </div>
              )}

              {displayMode === 'english' &&
                activeMefareshData.en.length === 0 &&
                activeMefareshData.he.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      Available in Hebrew original (no English translation on Sefaria for this
                      passage):
                    </p>
                    {activeMefareshData.he.map((para, idx) => (
                      <p
                        key={`he-fallback-${idx}`}
                        dir="rtl"
                        className="font-hebrew text-base leading-[1.85] text-app-ink text-right"
                      >
                        {para}
                      </p>
                    ))}
                  </div>
                )}

              <p className="text-[11px] text-stone-400 dark:text-stone-500 pt-1">
                Saved locally for offline review · Source: Sefaria Classical Library
              </p>
            </div>
          ) : (
            <p className="py-3 text-xs text-stone-500 dark:text-stone-400">
              {activeMefareshMeta?.label} does not have a separate comment recorded on{' '}
              {tractateName} {chapter}:{mishnah.number}. Try another commentary above.
            </p>
          )}
        </div>
      )}

      {/* TAB 2: TALMUD, RAMBAM, SHULCHAN ARUCH & TANAKH CROSS-REFERENCES */}
      {activeTab === 'links' && (
        <div className="p-4 sm:p-5 space-y-4">
          {linksLoading ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-stone-500 dark:text-stone-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading Talmud, Rambam &amp; Halachah cross-references…</span>
            </div>
          ) : linksError ? (
            <p className="py-3 text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
              {linksError}
            </p>
          ) : groupedLinks.length === 0 ? (
            <p className="py-3 text-xs text-stone-500 dark:text-stone-400">
              No direct Talmud, Halachah, or Tanakh links found for {tractateName} {chapter}:
              {mishnah.number}.
            </p>
          ) : (
            <div className="space-y-5">
              {groupedLinks.map(([group, items]) => (
                <div key={group} className="space-y-2">
                  <p className="text-xs font-semibold text-app-accent">{group}</p>
                  <div className="divide-y divide-stone-200/70 dark:divide-stone-800 border-t border-b border-app-hairline">
                    {items.map((item) => {
                      const isExpanded = expandedRefId === item.id;
                      const preview = previewCache[item.ref];
                      const isLoadingPreview = previewLoadingId === item.id;
                      return (
                        <div key={item.id} className="py-2.5 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => handleTogglePreview(item)}
                              className="text-left text-xs font-medium text-app-ink hover:text-app-accent transition-colors cursor-pointer flex items-baseline gap-2"
                            >
                              <span className="tabular-nums">{item.ref}</span>
                              {item.heRef && (
                                <span
                                  dir="rtl"
                                  className="font-hebrew text-sm text-stone-500 dark:text-stone-400 font-normal"
                                >
                                  {item.heRef}
                                </span>
                              )}
                            </button>

                            <div className="flex items-center gap-3 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleTogglePreview(item)}
                                className="text-[11px] font-medium text-app-accent hover:underline cursor-pointer"
                              >
                                {isExpanded ? 'Hide text' : 'Preview'}
                              </button>
                              <a
                                href={item.sefariaUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] text-stone-500 hover:text-app-ink"
                              >
                                <span>Sefaria</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="p-3.5 rounded-md bg-app-canvas border border-app-hairline space-y-2.5">
                              {isLoadingPreview ? (
                                <div className="flex items-center gap-2 text-xs text-stone-500">
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  <span>Loading source passage…</span>
                                </div>
                              ) : previewError && !preview ? (
                                <p className="text-xs text-stone-500">{previewError}</p>
                              ) : preview ? (
                                <>
                                  {preview.he && (
                                    <p
                                      dir="rtl"
                                      className="font-hebrew text-base leading-[1.85] text-app-ink text-right whitespace-pre-line"
                                    >
                                      {preview.he}
                                    </p>
                                  )}
                                  {preview.en && (
                                    <p className="font-reader-en text-xs sm:text-sm leading-relaxed text-app-secondary whitespace-pre-line">
                                      {preview.en}
                                    </p>
                                  )}
                                </>
                              ) : null}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DIRECT SHIURIM & AUTHORITATIVE TORAH SITES */}
      {activeTab === 'portals' && (
        <div className="p-4 sm:p-5 space-y-3">
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Open audio shiurim, classical print scans, and commentary for{' '}
            <span className="font-medium text-app-ink tabular-nums">
              {tractateName} {chapter}:{mishnah.number}
            </span>
            :
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {AUTHORITATIVE_TORAH_RESOURCES.map((res) => (
              <a
                key={res.id}
                href={res.buildChapterUrl(slug, tractateName, chapter, mishnah.number)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] p-3 rounded-md bg-app-canvas border border-app-hairline hover:border-app-accent transition-colors flex items-center justify-between gap-3 group"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-app-ink group-hover:text-app-accent truncate">
                    {res.name}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                    {res.category}
                  </p>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-stone-400 group-hover:text-app-accent shrink-0" />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
