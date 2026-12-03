import React, { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutEntry {
  keys: string[];
  description: string;
}

interface ShortcutGroup {
  title: string;
  items: ShortcutEntry[];
}

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'Navigation',
    items: [
      { keys: ['1–5'], description: 'Switch tabs (Reader, Stories, Memorial, Favorites, Offline)' },
      { keys: ['←', '['], description: 'Previous chapter' },
      { keys: ['→', ']'], description: 'Next chapter' },
      { keys: ['⌘K'], description: 'Search text, sages, glossary & shiurim' },
      { keys: ['/'], description: 'Filter tractates in Table of Contents' },
      { keys: ['T'], description: 'Toggle Table of Contents sidebar' },
    ],
  },
  {
    title: 'Mishnah Study (Reader)',
    items: [
      { keys: ['J'], description: 'Focus next Mishnah' },
      { keys: ['K'], description: 'Focus previous Mishnah' },
      { keys: ['S'], description: 'Mark focused Mishnah as studied' },
      { keys: ['B'], description: 'Bookmark focused Mishnah' },
      { keys: ['H'], description: 'Highlight focused Mishnah' },
      { keys: ['E'], description: 'Toggle commentary on focused Mishnah' },
    ],
  },
  {
    title: 'Reading Display',
    items: [
      { keys: ['C'], description: 'Toggle all commentary on / off' },
      { keys: ['L'], description: 'Cycle language (Bilingual / Hebrew / English)' },
      { keys: ['+', '-'], description: 'Increase or decrease text size' },
      { keys: ['D'], description: 'Toggle Dark / Light mode' },
      { keys: ['F'], description: 'Toggle Distraction-Free Focus Mode' },
    ],
  },
  {
    title: 'Export & General',
    items: [
      { keys: ['P'], description: 'Download PDF for current view' },
      { keys: ['?'], description: 'Open or close this shortcuts guide' },
      { keys: ['Esc'], description: 'Close modal, clear focus, or exit Focus Mode' },
    ],
  },
];

interface KeyboardShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  open,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-2xl max-h-[85vh] flex flex-col rounded-xl bg-[#FBF9F5] dark:bg-[#1C1917] border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200/90 dark:border-stone-800/90">
          <div className="flex items-center gap-2.5">
            <Keyboard className="w-4 h-4 text-[#1E3A5F] dark:text-[#7DA5D8]" />
            <h2
              id="shortcuts-modal-title"
              className="font-editorial text-lg font-semibold text-[#1C1917] dark:text-[#EFECE6]"
            >
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-stone-500 hover:text-[#1C1917] dark:hover:text-[#EFECE6] hover:bg-stone-200/60 dark:hover:bg-stone-800/70 transition-colors cursor-pointer"
            aria-label="Close keyboard shortcuts"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Shortcut Groups */}
        <div className="flex-1 overflow-y-auto px-6 py-5 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          {SHORTCUT_GROUPS.map((group) => (
            <section key={group.title} className="space-y-2.5">
              <h3 className="text-xs font-semibold tracking-wide text-[#1E3A5F] dark:text-[#7DA5D8]">
                {group.title}
              </h3>
              <ul className="divide-y divide-stone-200/70 dark:divide-stone-800/70">
                {group.items.map((item) => (
                  <li
                    key={item.description}
                    className="py-2 flex items-center justify-between gap-3"
                  >
                    <span className="text-xs text-stone-700 dark:text-stone-300 leading-snug">
                      {item.description}
                    </span>
                    <span className="inline-flex items-center gap-1 shrink-0">
                      {item.keys.map((k, idx) => (
                        <React.Fragment key={k}>
                          {idx > 0 && item.keys.length === 2 && (
                            <span className="text-[10px] text-stone-400 dark:text-stone-500">
                              /
                            </span>
                          )}
                          <kbd className="min-w-[24px] px-1.5 py-0.5 text-[11px] font-mono font-medium text-center rounded bg-[#F4F0E8] dark:bg-[#26221E] text-[#1C1917] dark:text-[#EFECE6] border border-stone-300/90 dark:border-stone-700 shadow-2xs tabular-nums">
                            {k}
                          </kbd>
                        </React.Fragment>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-stone-200/90 dark:border-stone-800/90 bg-[#F4F0E8]/60 dark:bg-[#161412] flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
          <span>Shortcuts pause automatically while typing in text fields.</span>
          <span className="hidden sm:inline">
            Press{' '}
            <kbd className="px-1.5 py-0.5 text-[11px] font-mono rounded bg-[#FBF9F5] dark:bg-[#26221E] border border-stone-300/80 dark:border-stone-700 text-[#1C1917] dark:text-[#EFECE6]">
              ?
            </kbd>{' '}
            anytime
          </span>
        </div>
      </div>
    </div>
  );
};
