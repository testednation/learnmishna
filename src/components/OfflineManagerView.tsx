import React, { useRef, useState } from 'react';
import {
  Check,
  Download,
  Globe,
  HardDrive,
  Puzzle,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  downloadBrowserExtensionZip,
  type BrowserTarget,
} from '../services/extensionBuilder';
import {
  ALL_TRACTATES,
  clearOfflineCache,
  downloadTractateOffline,
  MISHNAH_ORDERS,
  TOTAL_CHAPTERS,
  TOTAL_TRACTATES,
} from '../services/offlineStore';
import type {
  ChazarahRecord,
  DailyGoalState,
  FavoriteItem,
  HighlightItem,
  MemorialStudySet,
  OrderInfo,
  StudyPlan,
} from '../types/mishnah';
import { ExtensionFlyoutPreview } from './ExtensionFlyoutPreview';
import { PWAInstallButton } from './PWAInstallButton';

interface OfflineManagerViewProps {
  cachedChapters: Set<string>;
  onRefreshCacheIndex: () => Promise<void>;
  favorites: FavoriteItem[];
  highlights: HighlightItem[];
  favoriteIds: Set<string>;
  memorialSets: MemorialStudySet[];
  studiedIds: Set<string>;
  mishnahNotes: Record<string, string>;
  dailyGoal: DailyGoalState;
  studyPlans: StudyPlan[];
  chazarahRecords: Record<string, ChazarahRecord>;
  onToggleFavoriteItem: (item: Omit<FavoriteItem, 'savedAt'>) => void;
  onOpenNameInMemorial: (englishName: string, hebrewName: string) => void;
  onImportBackup: (data: {
    favorites?: FavoriteItem[];
    highlights?: HighlightItem[];
    memorialSets?: MemorialStudySet[];
    studiedIds?: string[];
    mishnahNotes?: Record<string, string>;
    dailyGoal?: DailyGoalState;
    studyPlans?: StudyPlan[];
    chazarahRecords?: Record<string, ChazarahRecord>;
  }) => void;
}

export const OfflineManagerView: React.FC<OfflineManagerViewProps> = ({
  cachedChapters,
  onRefreshCacheIndex,
  favorites,
  highlights,
  favoriteIds,
  memorialSets,
  studiedIds,
  mishnahNotes,
  dailyGoal,
  studyPlans,
  chazarahRecords,
  onToggleFavoriteItem,
  onOpenNameInMemorial,
  onImportBackup,
}) => {
  const isOnline = useOnlineStatus();
  const [includeCommentary, setIncludeCommentary] = useState(true);
  const [downloadingLabel, setDownloadingLabel] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number; current: string }>({
    done: 0,
    total: 0,
    current: '',
  });
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [extGuide, setExtGuide] = useState<BrowserTarget>('chrome');
  const [downloadingExt, setDownloadingExt] = useState<BrowserTarget | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const countOrderCached = (order: OrderInfo): { cached: number; total: number } => {
    let cached = 0;
    let total = 0;
    for (const t of order.tractates) {
      total += t.chapters;
      for (let c = 1; c <= t.chapters; c++) {
        if (cachedChapters.has(`${t.sefariaSlug}.${c}`)) cached++;
      }
    }
    return { cached, total };
  };

  const runDownloadBatch = async (
    label: string,
    tractates: typeof ALL_TRACTATES
  ) => {
    if (!isOnline) {
      setStatusMessage('Connect to the internet to download additional tractates.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setDownloadingLabel(label);
    setStatusMessage(null);
    setProgress({ done: 0, total: tractates.length, current: tractates[0]?.name || '' });

    let completed = 0;
    let failed = 0;

    try {
      for (const tractate of tractates) {
        if (controller.signal.aborted) break;
        setProgress({
          done: completed,
          total: tractates.length,
          current: tractate.name,
        });

        let allCached = true;
        for (let c = 1; c <= tractate.chapters; c++) {
          if (!cachedChapters.has(`${tractate.sefariaSlug}.${c}`)) {
            allCached = false;
            break;
          }
        }

        if (!allCached) {
          try {
            await downloadTractateOffline(tractate, {
              includeCommentary,
              signal: controller.signal,
            });
          } catch (err) {
            if ((err as Error).name === 'AbortError') break;
            failed++;
          }
          await new Promise((r) => setTimeout(r, 320));
        }

        completed++;
        setProgress({
          done: completed,
          total: tractates.length,
          current: tractate.name,
        });
        await onRefreshCacheIndex();
      }

      if (controller.signal.aborted) {
        setStatusMessage(`Download paused after ${completed} of ${tractates.length} tractates.`);
      } else if (failed > 0) {
        setStatusMessage(
          `Saved ${completed - failed} tractates offline. ${failed} could not be fetched — you can retry anytime.`
        );
      } else {
        setStatusMessage(`${label} is now saved locally for offline reading.`);
      }
    } finally {
      setDownloadingLabel(null);
      abortRef.current = null;
      await onRefreshCacheIndex();
    }
  };

  const handleDownloadExtension = async (target: BrowserTarget) => {
    setDownloadingExt(target);
    try {
      await downloadBrowserExtensionZip(target);
      setExtGuide(target);
    } finally {
      setDownloadingExt(null);
    }
  };

  const handleCancelDownload = () => {
    abortRef.current?.abort();
  };

  const handleClearCache = async () => {
    await clearOfflineCache();
    await onRefreshCacheIndex();
    setStatusMessage(
      'Downloaded cache cleared. The bundled starter core (65 chapters across all 6 orders and all 22 Hebrew letters) remains available offline.'
    );
  };

  const handleExportBackup = () => {
    const payload = {
      version: 5,
      exportedAt: new Date().toISOString(),
      favorites,
      highlights,
      memorialSets,
      studiedIds: Array.from(studiedIds),
      mishnahNotes,
      dailyGoal,
      studyPlans,
      chazarahRecords,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seder-mishnah-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      onImportBackup({
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : undefined,
        highlights: Array.isArray(parsed.highlights) ? parsed.highlights : undefined,
        memorialSets: Array.isArray(parsed.memorialSets) ? parsed.memorialSets : undefined,
        studiedIds: Array.isArray(parsed.studiedIds) ? parsed.studiedIds : undefined,
        mishnahNotes:
          parsed.mishnahNotes && typeof parsed.mishnahNotes === 'object'
            ? parsed.mishnahNotes
            : undefined,
        dailyGoal:
          parsed.dailyGoal && typeof parsed.dailyGoal.targetPerDay === 'number'
            ? parsed.dailyGoal
            : undefined,
        studyPlans: Array.isArray(parsed.studyPlans) ? parsed.studyPlans : undefined,
        chazarahRecords:
          parsed.chazarahRecords && typeof parsed.chazarahRecords === 'object'
            ? parsed.chazarahRecords
            : undefined,
      });
      setStatusMessage('Study backup restored successfully.');
    } catch {
      setStatusMessage(
        'Could not read backup file. Please select a valid Seder Mishnah JSON export.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const overallPercent = Math.round((cachedChapters.size / Math.max(1, TOTAL_CHAPTERS)) * 100);

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-10 pt-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:py-10 md:pb-12 bg-app-canvas text-app-ink">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Header */}
        <header className="pb-6 border-b border-app-hairline flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs tracking-wide text-stone-500 dark:text-stone-400">
              PWA Offline App · Browser Extension · Local Storage
            </p>
            <h1 className="mt-2 font-editorial text-2xl sm:text-3xl font-semibold text-app-ink">
              Offline Library &amp; Browser Extension
            </h1>
          </div>

          <div className="inline-flex items-center gap-2 text-xs text-stone-600 dark:text-stone-400">
            {isOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-app-accent" />
                <span>Online · Ready to sync</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-stone-500" />
                <span>Offline · Using saved library</span>
              </>
            )}
          </div>
        </header>

        {/* Section 1: Chrome & Firefox Extension with Live Flyout */}
        <section className="p-5 sm:p-7 rounded-lg border border-app-hairline bg-app-surface space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2 max-w-xl">
              <div className="flex items-center gap-2 text-xs font-medium text-app-accent">
                <Puzzle className="w-4 h-4" />
                <span>Manifest V3 Extension · Works Offline on Any Webpage</span>
              </div>
              <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-app-ink">
                Chrome &amp; Firefox Name Flyout Extension
              </h2>
              <p className="text-sm text-app-secondary leading-relaxed">
                Whenever you highlight a Hebrew or English Jewish name while browsing
                obituaries, articles, or emails, Seder Mishnah automatically offers a clean
                side flyout with vocalized Mishnayot, English translation, Neshamah closing
                passages, and bookmarking—completely offline.
              </p>
            </div>

            <div className="flex flex-col sm:items-end gap-2 shrink-0">
              <button
                type="button"
                disabled={downloadingExt !== null}
                onClick={() => handleDownloadExtension('chrome')}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-app-accent transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {downloadingExt === 'chrome'
                    ? 'Packaging...'
                    : 'Download for Chrome / Edge (.zip)'}
                </span>
              </button>

              <button
                type="button"
                disabled={downloadingExt !== null}
                onClick={() => handleDownloadExtension('firefox')}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>
                  {downloadingExt === 'firefox'
                    ? 'Packaging...'
                    : 'Download for Firefox (.zip)'}
                </span>
              </button>
            </div>
          </div>

          {/* Live Interactive Flyout Demo */}
          <ExtensionFlyoutPreview
            favoriteIds={favoriteIds}
            onToggleFavoriteItem={onToggleFavoriteItem}
            onOpenInMemorial={onOpenNameInMemorial}
          />

          {/* Compact Install Instructions */}
          <div className="pt-2 border-t border-stone-200/80 dark:border-stone-800 space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-stone-600 dark:text-stone-400">
                Install Guide:
              </span>
              <div className="inline-flex items-center p-0.5 rounded bg-stone-200/70 dark:bg-stone-800">
                {(['chrome', 'firefox'] as BrowserTarget[]).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setExtGuide(b)}
                    className={`min-h-[40px] sm:min-h-0 px-3 sm:px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                      extGuide === b
                        ? 'bg-app-elevated text-app-ink shadow-xs'
                        : 'text-stone-500 dark:text-stone-400'
                    }`}
                  >
                    {b === 'chrome' ? 'Chrome / Edge / Brave' : 'Firefox'}
                  </button>
                ))}
              </div>
            </div>

            {extGuide === 'chrome' ? (
              <ol className="text-xs text-stone-600 dark:text-stone-400 space-y-1.5 list-decimal list-inside leading-relaxed">
                <li>Unzip <code className="font-mono text-stone-800 dark:text-stone-200">seder-mishnah-chrome-extension.zip</code> into a folder.</li>
                <li>Open <code className="font-mono text-stone-800 dark:text-stone-200">chrome://extensions</code> and enable <strong>Developer mode</strong> (top right).</li>
                <li>Click <strong>Load unpacked</strong> and pick the unzipped folder. Mark any name on any webpage (or right-click it) to open the Mishnayot flyout.</li>
              </ol>
            ) : (
              <ol className="text-xs text-stone-600 dark:text-stone-400 space-y-1.5 list-decimal list-inside leading-relaxed">
                <li>Unzip <code className="font-mono text-stone-800 dark:text-stone-200">seder-mishnah-firefox-extension.zip</code> into a folder.</li>
                <li>Open <code className="font-mono text-stone-800 dark:text-stone-200">about:debugging#/runtime/this-firefox</code> in Firefox.</li>
                <li>Click <strong>Load Temporary Add-on…</strong> and select <code className="font-mono text-stone-800 dark:text-stone-200">manifest.json</code> inside the folder.</li>
              </ol>
            )}
          </div>
        </section>

        {/* Section 2: Install Web App Offline (PWA) */}
        <section className="p-5 sm:p-7 rounded-lg border border-app-hairline bg-app-elevated flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="font-editorial text-xl font-semibold text-app-ink">
              Install Web App on Mobile or Desktop
            </h2>
            <p className="text-sm text-app-secondary leading-relaxed">
              Install Seder Mishnah to your home screen or desktop so it opens full-screen
              without an internet connection. Every chapter you open is automatically saved
              locally.
            </p>
          </div>
          <div className="shrink-0">
            <PWAInstallButton variant="primary" alwaysShowGuide />
          </div>
        </section>

        {/* Section 3: Download All 6 Orders for Offline Study */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-app-ink">
                Six Orders Offline Text Archive
              </h2>
              <p className="mt-1 text-sm text-stone-600 dark:text-stone-400 tabular-nums">
                {cachedChapters.size} of {TOTAL_CHAPTERS} chapters saved offline ({overallPercent}%)
                <span className="mx-2" aria-hidden="true">·</span>
                {TOTAL_TRACTATES} Tractates total
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-stone-600 dark:text-stone-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeCommentary}
                  disabled={!!downloadingLabel}
                  onChange={(e) => setIncludeCommentary(e.target.checked)}
                  className="rounded border-stone-300"
                />
                <span>Include English commentary</span>
              </label>

              {downloadingLabel ? (
                <button
                  type="button"
                  onClick={handleCancelDownload}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border border-app-hairline text-app-ink hover:bg-stone-200/60 dark:hover:bg-stone-800 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Stop Download</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!isOnline}
                  onClick={() => runDownloadBatch('All Six Orders (Shas Mishnayot)', ALL_TRACTATES)}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-app-accent disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-default whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Complete Shas</span>
                </button>
              )}
            </div>
          </div>

          {/* Active Download Progress */}
          {downloadingLabel && (
            <div className="p-4 rounded-md border border-app-hairline bg-app-surface space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-app-ink">
                  Downloading {downloadingLabel}: {progress.current}
                </span>
                <span className="text-stone-600 dark:text-stone-400 tabular-nums">
                  {progress.done} / {progress.total} tractates
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                <div
                  className="h-full transition-all duration-200"
                  style={{
                    width: `${
                      progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0
                    }%`,
                    backgroundColor: 'var(--app-accent)',
                  }}
                />
              </div>
            </div>
          )}

          {statusMessage && (
            <p className="text-xs text-app-accent font-medium">
              {statusMessage}
            </p>
          )}

          {/* Per-Order Rows */}
          <div className="divide-y divide-stone-200 dark:divide-stone-800 border-t border-b border-stone-200 dark:border-stone-800">
            {MISHNAH_ORDERS.map((order, idx) => {
              const { cached, total } = countOrderCached(order);
              const isComplete = cached >= total;
              const pct = total > 0 ? Math.round((cached / total) * 100) : 0;

              return (
                <div
                  key={order.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-baseline gap-3">
                      <span className="text-sm font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                        {idx + 1}. {order.fullName}
                      </span>
                      <span className="font-hebrew text-base text-stone-500 dark:text-stone-400">
                        {order.heName}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                      {order.tractates.length} tractates
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {cached} / {total} chapters saved ({pct}%)
                    </p>
                  </div>

                  <div className="shrink-0">
                    {isComplete ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] dark:text-[#7DA5D8]">
                        <Check className="w-3.5 h-3.5" />
                        <span>Saved Offline</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!!downloadingLabel || !isOnline}
                        onClick={() => runDownloadBatch(order.fullName, order.tractates)}
                        className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-1.5 text-xs font-medium rounded-md border border-app-hairline text-app-ink hover:bg-stone-200/60 dark:hover:bg-stone-800 disabled:opacity-40 transition-colors active:scale-[0.98] cursor-pointer disabled:cursor-default whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Order</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 4: Backup & Storage Management */}
        <section className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <HardDrive className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" />
            <div className="text-xs text-stone-500 dark:text-stone-400 space-y-0.5">
              <p className="font-medium text-stone-700 dark:text-stone-300">
                Personal Data &amp; Local Cache
              </p>
              <p>
                Bookmarks, highlights, notes, memorial lists, and reading progress are auto-saved
                in your browser. Export a backup JSON anytime.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportBackup}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md border border-app-hairline text-app-secondary hover:bg-stone-200/50 dark:hover:bg-stone-800 active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Backup</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md border border-app-hairline text-app-secondary hover:bg-stone-200/50 dark:hover:bg-stone-800 active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Restore Backup</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />

            <button
              type="button"
              disabled={!!downloadingLabel}
              onClick={handleClearCache}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md text-stone-500 hover:text-red-700 dark:hover:text-red-400 active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Cache</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
