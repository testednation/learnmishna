import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Search, Check, X } from 'lucide-react';
import { MISHNAH_ORDERS } from '../services/offlineStore';
import type { OrderInfo, TractateInfo } from '../types/mishnah';
import { numberToHebrew } from '../utils/hebrewUtils';

interface TocSidebarProps {
  currentSlug: string;
  currentChapter: number;
  cachedChapters: Set<string>;
  studiedIds: Set<string>;
  focusSearchNonce?: number;
  onSelectChapter: (slug: string, chapter: number) => void;
  onCloseMobile?: () => void;
}

export const TocSidebar: React.FC<TocSidebarProps> = ({
  currentSlug,
  currentChapter,
  cachedChapters,
  studiedIds,
  focusSearchNonce = 0,
  onSelectChapter,
  onCloseMobile,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (focusSearchNonce > 0) {
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      });
    }
  }, [focusSearchNonce]);

  // Auto-expand the order containing the currently active tractate
  const activeOrderId = useMemo(() => {
    for (const o of MISHNAH_ORDERS) {
      if (o.tractates.some((t) => t.sefariaSlug === currentSlug)) return o.id;
    }
    return 'zeraim';
  }, [currentSlug]);

  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>(() => ({
    [activeOrderId]: true,
  }));

  const [expandedTractate, setExpandedTractate] = useState<string>(currentSlug);

  const toggleOrder = (orderId: string) => {
    setExpandedOrders((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  };

  const filteredOrders: OrderInfo[] = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return MISHNAH_ORDERS;
    return MISHNAH_ORDERS.map((order) => ({
      ...order,
      tractates: order.tractates.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.heName.includes(q) ||
          order.name.toLowerCase().includes(q) ||
          order.heName.includes(q)
      ),
    })).filter((o) => o.tractates.length > 0);
  }, [searchQuery]);

  const countCachedChapters = (tractate: TractateInfo): number => {
    let count = 0;
    for (let c = 1; c <= tractate.chapters; c++) {
      if (cachedChapters.has(`${tractate.sefariaSlug}.${c}`)) count++;
    }
    return count;
  };

  const isChapterStudied = (slug: string, ch: number, totalM: number): boolean => {
    if (!totalM) return false;
    let studied = 0;
    for (let m = 1; m <= totalM; m++) {
      if (studiedIds.has(`${slug}.${ch}.${m}`)) studied++;
    }
    return studied > 0 && studied === totalM;
  };

  return (
    <aside
      aria-label="Table of Contents — Six Orders of the Mishnah"
      className="h-full flex flex-col bg-[#F4F0E8] dark:bg-[#1A1715] border-r border-stone-200/90 dark:border-stone-800/90 select-none"
    >
      {/* TOC Header + Search */}
      <div className="p-4 border-b border-stone-200/80 dark:border-stone-800/80 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-base font-semibold text-[#1C1917] dark:text-[#EFECE6]">
              Table of Contents
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 tabular-nums">
              6 Orders · 63 Tractates
            </p>
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-md text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 cursor-pointer"
              aria-label="Close table of contents"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                if (searchQuery) {
                  setSearchQuery('');
                } else {
                  searchInputRef.current?.blur();
                }
              } else if (e.key === 'Enter' && searchQuery.trim()) {
                const firstTractate = filteredOrders[0]?.tractates[0];
                if (firstTractate) {
                  e.preventDefault();
                  onSelectChapter(firstTractate.sefariaSlug, 1);
                  setExpandedTractate(firstTractate.sefariaSlug);
                  setSearchQuery('');
                  searchInputRef.current?.blur();
                  onCloseMobile?.();
                }
              }
            }}
            placeholder="Find tractate (English or עברית)..."
            className="w-full pl-8 pr-8 py-1.5 text-xs rounded-md bg-[#FBF9F5] dark:bg-[#141210] border border-stone-300/80 dark:border-stone-700/80 text-[#1C1917] dark:text-[#EFECE6] placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A5F] dark:focus:border-[#7DA5D8]"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd
              aria-hidden="true"
              className="hidden lg:inline-block absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.2 text-[10px] font-mono text-stone-400 dark:text-stone-500 border border-stone-300/70 dark:border-stone-700/70 rounded pointer-events-none"
            >
              /
            </kbd>
          )}
        </div>
      </div>

      {/* Six Orders Tree */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
        {filteredOrders.length === 0 ? (
          <p className="px-3 py-6 text-xs text-stone-500 dark:text-stone-400 text-center">
            No tractates match &ldquo;{searchQuery}&rdquo;.
          </p>
        ) : (
          filteredOrders.map((order, orderIdx) => {
            const isOpen = searchQuery.trim().length > 0 || !!expandedOrders[order.id];
            return (
              <div key={order.id} className="pb-1">
                <button
                  type="button"
                  onClick={() => toggleOrder(order.id)}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-left hover:bg-stone-200/60 dark:hover:bg-stone-800/60 transition-colors cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-[#1C1917] dark:text-[#EFECE6] block truncate">
                        {orderIdx + 1}. {order.name}
                      </span>
                      <span className="text-[11px] text-stone-500 dark:text-stone-400 block truncate">
                        {order.meaning}
                      </span>
                    </div>
                  </div>
                  <span className="font-hebrew text-sm text-stone-600 dark:text-stone-400 shrink-0">
                    {order.heName.replace(/^סדר /, '')}
                  </span>
                </button>

                {isOpen && (
                  <div className="mt-1 ml-3 pl-2.5 border-l border-stone-300/70 dark:border-stone-700/70 space-y-0.5">
                    {order.tractates.map((tractate) => {
                      const isCurrentTractate = tractate.sefariaSlug === currentSlug;
                      const isTractateExpanded = expandedTractate === tractate.sefariaSlug;
                      const cachedCount = countCachedChapters(tractate);
                      const fullyCached = cachedCount === tractate.chapters;

                      return (
                        <div key={tractate.id}>
                          <button
                            type="button"
                            onClick={() => {
                              if (isTractateExpanded) {
                                setExpandedTractate('');
                              } else {
                                setExpandedTractate(tractate.sefariaSlug);
                              }
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-left transition-colors cursor-pointer ${
                              isCurrentTractate
                                ? 'bg-[#1E3A5F]/10 dark:bg-[#7DA5D8]/15 text-[#1E3A5F] dark:text-[#7DA5D8] font-medium'
                                : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200/50 dark:hover:bg-stone-800/50'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-xs truncate">{tractate.name}</span>
                              {fullyCached && (
                                <Check
                                  className="w-3 h-3 text-stone-500 dark:text-stone-400 shrink-0"
                                  aria-label="Available offline"
                                />
                              )}
                            </div>
                            <span className="flex items-center gap-2 shrink-0">
                              <span className="font-hebrew text-xs text-stone-500 dark:text-stone-400">
                                {tractate.heName}
                              </span>
                              <span className="text-[10px] text-stone-400 dark:text-stone-500 tabular-nums w-4 text-right">
                                {tractate.chapters}
                              </span>
                            </span>
                          </button>

                          {isTractateExpanded && (
                            <div className="px-2 py-2 grid grid-cols-5 gap-1">
                              {Array.from({ length: tractate.chapters }, (_, i) => i + 1).map(
                                (chNum) => {
                                  const isSelected =
                                    isCurrentTractate && currentChapter === chNum;
                                  const isCached = cachedChapters.has(
                                    `${tractate.sefariaSlug}.${chNum}`
                                  );
                                  const isDone = isChapterStudied(
                                    tractate.sefariaSlug,
                                    chNum,
                                    tractate.chapterLengths[chNum - 1] || 0
                                  );

                                  return (
                                    <button
                                      key={chNum}
                                      type="button"
                                      onClick={() => {
                                        onSelectChapter(tractate.sefariaSlug, chNum);
                                        onCloseMobile?.();
                                      }}
                                      title={`Chapter ${chNum} (פרק ${numberToHebrew(chNum)})${
                                        isCached ? ' · Saved offline' : ''
                                      }`}
                                      className={`relative h-8 rounded text-xs tabular-nums transition-colors cursor-pointer flex items-center justify-center ${
                                        isSelected
                                          ? 'bg-[#1E3A5F] dark:bg-[#2C4F7C] text-[#FBF9F5] font-semibold'
                                          : isDone
                                          ? 'bg-stone-200/90 dark:bg-stone-800 text-[#1E3A5F] dark:text-[#7DA5D8] font-medium'
                                          : isCached
                                          ? 'bg-[#FBF9F5] dark:bg-[#221F1C] text-stone-800 dark:text-stone-200 border border-stone-300/70 dark:border-stone-700/70 hover:border-[#1E3A5F] dark:hover:border-[#7DA5D8]'
                                          : 'text-stone-500 dark:text-stone-400 hover:bg-stone-200/70 dark:hover:bg-stone-800/70'
                                      }`}
                                    >
                                      {chNum}
                                    </button>
                                  );
                                }
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </nav>
    </aside>
  );
};
