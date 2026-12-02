import React, { useState } from 'react';
import { Bookmark, ExternalLink, RefreshCw, X } from 'lucide-react';
import {
  EXTENSION_MISHNAH_BY_LETTER,
  type ExtensionMishnahEntry,
} from '../data/extensionMishnahData';
import type { FavoriteItem } from '../types/mishnah';
import {
  convertEnglishNameToHebrew,
  extractHebrewLettersForAcrostic,
  numberToHebrew,
} from '../utils/hebrewUtils';

interface FlyoutSlot {
  display: string;
  norm: string;
  isNeshamah: boolean;
  poolIdx: number;
  entry: ExtensionMishnahEntry;
}

interface ExtensionFlyoutPreviewProps {
  favoriteIds: Set<string>;
  onToggleFavoriteItem: (item: Omit<FavoriteItem, 'savedAt'>) => void;
  onOpenInMemorial: (englishName: string, hebrewName: string) => void;
}

const NESHAMAH = ['נ', 'ש', 'מ', 'ה'];

function buildFlyoutSlots(hebrewName: string, includeNeshamah: boolean): FlyoutSlot[] {
  const letters = extractHebrewLettersForAcrostic(hebrewName);
  const seq = [
    ...letters.map((l) => ({ display: l.display, norm: l.normalized, isNeshamah: false })),
    ...(includeNeshamah
      ? NESHAMAH.map((n) => ({ display: n, norm: n, isNeshamah: true }))
      : []),
  ];

  const used: Record<string, number> = {};
  const result: FlyoutSlot[] = [];

  for (const item of seq) {
    const pool = EXTENSION_MISHNAH_BY_LETTER[item.norm] || [];
    if (pool.length === 0) continue;
    const offset = used[item.norm] || 0;
    used[item.norm] = offset + 1;
    const poolIdx = offset % pool.length;
    result.push({
      ...item,
      poolIdx,
      entry: pool[poolIdx],
    });
  }
  return result;
}

export const ExtensionFlyoutPreview: React.FC<ExtensionFlyoutPreviewProps> = ({
  favoriteIds,
  onToggleFavoriteItem,
  onOpenInMemorial,
}) => {
  const [flyoutOpen, setFlyoutOpen] = useState(false);
  const [markedEnglish, setMarkedEnglish] = useState('');
  const [markedHebrew, setMarkedHebrew] = useState('');
  const [includeNeshamah, setIncludeNeshamah] = useState(true);
  const [slots, setSlots] = useState<FlyoutSlot[]>([]);

  const openForMarkedText = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    const conv = convertEnglishNameToHebrew(cleaned);
    if (!conv.hebrew) return;
    setMarkedEnglish(conv.english || cleaned);
    setMarkedHebrew(conv.hebrew);
    setSlots(buildFlyoutSlots(conv.hebrew, includeNeshamah));
    setFlyoutOpen(true);
  };

  const handleSampleMouseUp = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    const text = sel.toString().trim();
    if (text.length >= 2 && text.length <= 40) {
      openForMarkedText(text);
    }
  };

  const handleSwap = (slotIdx: number) => {
    setSlots((prev) =>
      prev.map((slot, i) => {
        if (i !== slotIdx) return slot;
        const pool = EXTENSION_MISHNAH_BY_LETTER[slot.norm] || [];
        if (pool.length <= 1) return slot;
        const nextIdx = (slot.poolIdx + 1) % pool.length;
        return { ...slot, poolIdx: nextIdx, entry: pool[nextIdx] };
      })
    );
  };

  const handleToggleNeshamah = (checked: boolean) => {
    setIncludeNeshamah(checked);
    setSlots(buildFlyoutSlots(markedHebrew, checked));
  };

  return (
    <div className="space-y-4">
      {/* Interactive Sample Text Area */}
      <div className="p-5 rounded-md bg-[#FBF9F5] dark:bg-[#141210] border border-stone-200 dark:border-stone-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
            Interactive Flyout Demo — Highlight any name below (or tap a name on mobile)
          </p>
        </div>

        <p
          onMouseUp={handleSampleMouseUp}
          className="font-editorial text-[15px] leading-relaxed text-stone-800 dark:text-stone-200 select-text"
        >
          Community Yahrzeit Notice: This Shabbat we remember{' '}
          <button
            type="button"
            onClick={() => openForMarkedText('Abraham')}
            className="underline decoration-dotted underline-offset-4 text-[#1E3A5F] dark:text-[#7DA5D8] hover:decoration-solid cursor-pointer"
          >
            Abraham
          </button>{' '}
          ben Isaac,{' '}
          <button
            type="button"
            onClick={() => openForMarkedText('Sarah Miriam')}
            className="underline decoration-dotted underline-offset-4 text-[#1E3A5F] dark:text-[#7DA5D8] hover:decoration-solid cursor-pointer"
          >
            Sarah Miriam
          </button>{' '}
          bat Rachel, and{' '}
          <button
            type="button"
            onClick={() => openForMarkedText('משה')}
            className="font-hebrew text-lg underline decoration-dotted underline-offset-4 text-[#1E3A5F] dark:text-[#7DA5D8] hover:decoration-solid cursor-pointer"
          >
            משה
          </button>{' '}
          ben David. Highlight any name in this paragraph to open the extension flyout.
        </p>
      </div>

      {/* Simulated Browser Extension Flyout Drawer */}
      {flyoutOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="flex-1 bg-black/35 backdrop-blur-[1px]"
            onClick={() => setFlyoutOpen(false)}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Seder Mishnah Extension Flyout"
            className="w-full max-w-[440px] h-full bg-[#FBF9F5] dark:bg-[#141210] border-l border-stone-200 dark:border-stone-800 shadow-2xl flex flex-col"
          >
            {/* Flyout Top Bar */}
            <div className="px-5 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3">
              <div>
                <p className="font-editorial text-base font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                  Seder Mishnah Flyout
                </p>
                <p className="text-[11px] text-stone-500 dark:text-stone-400">
                  Browser Extension Preview · Offline 22-Letter Library
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFlyoutOpen(false)}
                className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-2 rounded-md text-stone-500 hover:text-[#1C1917] dark:hover:text-[#EFECE6] cursor-pointer flex items-center justify-center"
                aria-label="Close flyout"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Dedication Header */}
            <div className="px-5 py-4 bg-[#F4F0E8]/80 dark:bg-[#1C1917] border-b border-stone-200 dark:border-stone-800 space-y-2.5">
              <p
                dir="rtl"
                className="font-hebrew text-2xl font-bold text-right text-[#1C1917] dark:text-[#EFECE6]"
              >
                לעילוי נשמת {markedHebrew}
              </p>
              <div className="flex items-center justify-between gap-2 text-xs text-stone-600 dark:text-stone-400">
                <span>
                  Marked: <strong className="text-[#1C1917] dark:text-[#EFECE6]">{markedEnglish}</strong>
                </span>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeNeshamah}
                    onChange={(e) => handleToggleNeshamah(e.target.checked)}
                    className="rounded border-stone-300 text-[#1E3A5F]"
                  />
                  <span>Include נשמה</span>
                </label>
              </div>
            </div>

            {/* Flyout Mishnayot Stream */}
            <div className="flex-1 overflow-y-auto px-5 divide-y divide-stone-200 dark:divide-stone-800">
              {slots.map((slot, idx) => {
                const m = slot.entry;
                const favId = `${m.slug}.${m.ch}.${m.num}`;
                const isFav = favoriteIds.has(favId);
                return (
                  <div key={`${slot.norm}-${idx}`} className="py-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 text-xs text-stone-500 dark:text-stone-400">
                        <span className="font-hebrew text-xl font-bold text-[#1E3A5F] dark:text-[#7DA5D8]">
                          {slot.display}
                        </span>
                        <span className="font-medium text-[#1C1917] dark:text-[#EFECE6]">
                          {m.name} {m.ch}:{m.num}
                        </span>
                        {slot.isNeshamah && <span>· Neshamah</span>}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleSwap(idx)}
                          className="px-2 py-1 text-[11px] rounded border border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-800 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Swap</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onToggleFavoriteItem({
                              id: favId,
                              sefariaSlug: m.slug,
                              tractateName: m.name,
                              tractateHeName: m.heName,
                              chapter: m.ch,
                              mishnahNumber: m.num,
                              he: m.he,
                              en: m.en,
                              explanation: m.expl,
                            })
                          }
                          className={`p-1.5 rounded cursor-pointer ${
                            isFav
                              ? 'text-[#1E3A5F] dark:text-[#7DA5D8]'
                              : 'text-stone-400 hover:text-stone-700 dark:hover:text-stone-200'
                          }`}
                          aria-label={isFav ? 'Remove bookmark' : 'Bookmark Mishnah'}
                        >
                          <Bookmark className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    </div>

                    <p
                      dir="rtl"
                      className="font-hebrew text-xl leading-[1.9] text-right text-[#1C1917] dark:text-[#EFECE6]"
                    >
                      {m.he}
                    </p>
                    <p className="font-editorial text-sm leading-[1.7] text-stone-700 dark:text-stone-300">
                      {m.en}
                    </p>
                    <p className="text-[11px] text-stone-400 dark:text-stone-500 font-hebrew text-right">
                      {m.heName} {numberToHebrew(m.ch)}:{numberToHebrew(m.num)}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Flyout Footer */}
            <div className="px-5 py-3.5 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3">
              <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                {slots.length} Mishnayot loaded
              </span>
              <button
                type="button"
                onClick={() => {
                  setFlyoutOpen(false);
                  onOpenInMemorial(markedEnglish, markedHebrew);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1E3A5F] dark:bg-[#2C4F7C] text-[#FBF9F5] hover:bg-[#162C49] transition-colors cursor-pointer"
              >
                <span>Open in Memorial Sheet</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
