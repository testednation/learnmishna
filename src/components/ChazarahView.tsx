import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Eye, RotateCcw, SkipForward } from 'lucide-react';
import { getOfflineMishnahById, type OfflineMishnahLookup } from '../services/offlineStore';
import type { ChazarahRecord, DailyGoalState } from '../types/mishnah';
import { numberToHebrew } from '../utils/hebrewUtils';
import { buildChazarahQueue, type ChazarahQueueItem } from '../utils/studySchedules';

interface ChazarahViewProps {
  dailyGoal: DailyGoalState;
  studiedIds: Set<string>;
  chazarahRecords: Record<string, ChazarahRecord>;
  onMarkReviewed: (mishnahId: string) => void;
  onOpenInReader: (slug: string, chapter: number, targetMishnah?: number) => void;
  onGoToReader: () => void;
}

function getOpeningCue(hebrew: string, wordCount = 7): string {
  const words = hebrew.trim().split(/\s+/).filter(Boolean);
  if (words.length <= wordCount) return hebrew;
  return `${words.slice(0, wordCount).join(' ')}…`;
}

export const ChazarahView: React.FC<ChazarahViewProps> = ({
  dailyGoal,
  studiedIds,
  chazarahRecords,
  onMarkReviewed,
  onOpenInReader,
  onGoToReader,
}) => {
  const queue = useMemo(
    () => buildChazarahQueue(dailyGoal, studiedIds, chazarahRecords),
    [dailyGoal, studiedIds, chazarahRecords]
  );

  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const [earlyReviewId, setEarlyReviewId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [lookup, setLookup] = useState<OfflineMishnahLookup | null>(null);
  const [loadingText, setLoadingText] = useState(false);

  // Determine the currently active recall card item
  const activeItem: ChazarahQueueItem | null = useMemo(() => {
    if (earlyReviewId) {
      const found =
        queue.dueNow.find((i) => i.mishnahId === earlyReviewId) ??
        queue.upcoming.find((i) => i.mishnahId === earlyReviewId);
      if (found) return found;
    }
    const unskipped = queue.dueNow.find((i) => !skippedIds.includes(i.mishnahId));
    return unskipped ?? queue.dueNow[0] ?? null;
  }, [earlyReviewId, queue.dueNow, queue.upcoming, skippedIds]);

  useEffect(() => {
    setRevealed(false);
    if (!activeItem) {
      setLookup(null);
      return;
    }
    let cancelled = false;
    setLoadingText(true);
    getOfflineMishnahById(activeItem.mishnahId)
      .then((res) => {
        if (!cancelled) {
          setLookup(res);
          setLoadingText(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLookup(null);
          setLoadingText(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeItem?.mishnahId]);

  const handleCompleteReview = () => {
    if (!activeItem) return;
    onMarkReviewed(activeItem.mishnahId);
    setRevealed(false);
    setEarlyReviewId(null);
    setSkippedIds((prev) => prev.filter((id) => id !== activeItem.mishnahId));
  };

  const handleSkip = () => {
    if (!activeItem) return;
    setRevealed(false);
    setEarlyReviewId(null);
    setSkippedIds((prev) => {
      const next = prev.includes(activeItem.mishnahId) ? prev : [...prev, activeItem.mishnahId];
      // Reset cycle if all due items have been skipped once
      if (next.length >= queue.dueNow.length) return [];
      return next;
    });
  };

  return (
    <div className="space-y-8">
      {/* 3-Metric Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 sm:p-5 rounded-lg border border-app-hairline bg-app-surface">
          <p className="text-xs text-stone-500 dark:text-stone-400">Due for Review</p>
          <p className="mt-1 font-editorial text-2xl sm:text-3xl font-semibold text-app-ink tabular-nums">
            {queue.dueNow.length}
          </p>
        </div>
        <div className="p-4 sm:p-5 rounded-lg border border-app-hairline bg-app-surface">
          <p className="text-xs text-stone-500 dark:text-stone-400">Scheduled Upcoming</p>
          <p className="mt-1 font-editorial text-2xl sm:text-3xl font-semibold text-app-ink tabular-nums">
            {queue.upcoming.length}
          </p>
        </div>
        <div className="p-4 sm:p-5 rounded-lg border border-app-hairline bg-app-surface">
          <p className="text-xs text-stone-500 dark:text-stone-400">Reviews Completed</p>
          <p className="mt-1 font-editorial text-2xl sm:text-3xl font-semibold text-app-accent tabular-nums">
            {queue.totalReviewsCompleted}
          </p>
        </div>
      </section>

      {/* Empty State when no Mishnayot studied yet */}
      {queue.totalTracked === 0 ? (
        <div className="py-14 px-5 text-center space-y-4 border border-app-hairline rounded-lg bg-app-surface/40">
          <RotateCcw className="w-7 h-7 mx-auto text-stone-400" />
          <div className="space-y-1.5">
            <h2 className="font-editorial text-lg font-semibold text-app-ink">
              Spaced-Repetition Chazarah Queue
            </h2>
            <p className="text-sm text-stone-500 dark:text-stone-400 max-w-md mx-auto">
              Every Mishnah you mark as studied in the Reader is automatically scheduled for review
              at 1 day, 7 days, 30 days, and 90 days to anchor your learning.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToReader}
            className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-app-accent transition-colors active:scale-[0.98] cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Open Reader</span>
          </button>
        </div>
      ) : (
        <>
          {/* Interactive Recall Card */}
          {activeItem ? (
            <section className="p-5 sm:p-7 rounded-lg border border-app-hairline bg-app-surface space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-app-hairline">
                <div className="space-y-0.5">
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    {activeItem.stageLabel}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    {earlyReviewId
                      ? 'Early Review'
                      : `${queue.dueNow.length} due today`}
                  </p>
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-app-ink tabular-nums">
                      {activeItem.tractateName} {activeItem.chapter}:{activeItem.mishnahNumber}
                    </h2>
                    {activeItem.tractateHeName && (
                      <span dir="rtl" className="font-hebrew text-xl text-app-accent">
                        {activeItem.tractateHeName} {numberToHebrew(activeItem.chapter)}:
                        {numberToHebrew(activeItem.mishnahNumber)}
                      </span>
                    )}
                  </div>
                </div>

                {earlyReviewId && (
                  <button
                    type="button"
                    onClick={() => setEarlyReviewId(null)}
                    className="text-xs text-stone-500 hover:text-app-ink underline cursor-pointer"
                  >
                    Return to Due Queue
                  </button>
                )}
              </div>

              {loadingText ? (
                <p className="py-6 text-sm text-stone-500 dark:text-stone-400">
                  Loading Mishnah text…
                </p>
              ) : !lookup ? (
                <div className="py-4 space-y-2">
                  <p className="text-sm text-app-secondary">
                    This chapter is not stored in your offline cache yet. Open it in the Reader to
                    review and save it locally.
                  </p>
                </div>
              ) : !revealed ? (
                <div className="py-4 space-y-5">
                  <div className="space-y-2">
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      Opening words — recall the law or teaching before revealing
                    </p>
                    <p
                      dir="rtl"
                      className="font-hebrew text-2xl sm:text-[26px] leading-[1.9] text-app-ink text-right"
                    >
                      {getOpeningCue(lookup.mishnah.he)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setRevealed(true)}
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-4 py-2.5 sm:py-2 text-xs font-medium rounded-md border border-app-accent bg-app-accent-soft text-app-accent hover:opacity-90 transition-opacity active:scale-[0.98] cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Reveal Full Mishnah</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <p
                    dir="rtl"
                    className="font-hebrew text-xl sm:text-2xl leading-[1.95] text-app-ink text-right"
                  >
                    {lookup.mishnah.he}
                  </p>
                  <p className="font-editorial text-[15px] leading-[1.75] text-app-secondary">
                    {lookup.mishnah.en}
                  </p>
                </div>
              )}

              {/* Recall Card Footer Actions */}
              <div className="pt-4 border-t border-app-hairline flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCompleteReview}
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-app-accent transition-colors active:scale-[0.98] cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Reviewed — Schedule Next</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onOpenInReader(
                        activeItem.sefariaSlug,
                        activeItem.chapter,
                        activeItem.mishnahNumber
                      )
                    }
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-app-hairline bg-app-canvas text-app-ink hover:border-app-accent transition-colors active:scale-[0.98] cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Open in Reader</span>
                  </button>
                </div>

                {!earlyReviewId && queue.dueNow.length > 1 && (
                  <button
                    type="button"
                    onClick={handleSkip}
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs text-stone-500 hover:text-app-ink transition-colors cursor-pointer"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    <span>Skip for Now</span>
                  </button>
                )}
              </div>
            </section>
          ) : (
            <div className="p-6 rounded-lg border border-app-hairline bg-app-surface flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="font-editorial text-lg font-semibold text-app-ink">
                  All caught up on today&rsquo;s Chazarah
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Your next scheduled review arrives automatically when due, or select any upcoming
                  Mishnah below to review early.
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToReader}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-app-accent shrink-0 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Learn New Mishnayot</span>
              </button>
            </div>
          )}

          {/* Upcoming Scheduled Reviews */}
          {queue.upcoming.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-editorial text-lg font-semibold text-app-ink">
                  Upcoming Review Schedule
                </h3>
                <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  {queue.upcoming.length} scheduled
                </span>
              </div>

              <div className="divide-y divide-stone-200/80 dark:divide-stone-800 border-t border-b border-app-hairline">
                {queue.upcoming.slice(0, 15).map((item) => (
                  <div
                    key={item.mishnahId}
                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-medium text-app-ink tabular-nums">
                          {item.tractateName} {item.chapter}:{item.mishnahNumber}
                        </span>
                        {item.tractateHeName && (
                          <span dir="rtl" className="font-hebrew text-sm text-stone-500 dark:text-stone-400">
                            {item.tractateHeName} {numberToHebrew(item.chapter)}:
                            {numberToHebrew(item.mishnahNumber)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                        {item.stageLabel}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {item.daysUntilDue === 1
                          ? 'Due tomorrow'
                          : `Due in ${item.daysUntilDue} days (${item.nextDueDate})`}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEarlyReviewId(item.mishnahId)}
                        className="min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md border border-app-hairline text-app-secondary hover:border-app-accent hover:text-app-ink cursor-pointer"
                      >
                        Review Early
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenInReader(item.sefariaSlug, item.chapter, item.mishnahNumber)
                        }
                        className="min-h-[40px] sm:min-h-0 px-2.5 py-1.5 text-xs text-stone-500 hover:text-app-accent cursor-pointer"
                      >
                        Open
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
