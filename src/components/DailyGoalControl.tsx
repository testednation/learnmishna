import React, { useMemo, useState } from 'react';
import { BarChart3, Check, Flame, X } from 'lucide-react';
import type { DailyGoalState } from '../types/mishnah';
import { computeStreakMetrics, GOAL_PRESETS } from '../utils/studyGoal';

interface DailyGoalControlProps {
  dailyGoal: DailyGoalState;
  onUpdateTarget: (targetPerDay: number) => void;
  onOpenStudyHistory?: () => void;
}

export const DailyGoalControl: React.FC<DailyGoalControlProps> = ({
  dailyGoal,
  onUpdateTarget,
  onOpenStudyHistory,
}) => {
  const [open, setOpen] = useState(false);
  const [customValue, setCustomValue] = useState(String(dailyGoal.targetPerDay));

  const metrics = useMemo(() => computeStreakMetrics(dailyGoal), [dailyGoal]);
  const pct = Math.min(100, Math.round((metrics.todayCount / metrics.target) * 100));

  const handleSelectPreset = (val: number) => {
    setCustomValue(String(val));
    onUpdateTarget(val);
  };

  const handleCustomApply = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.max(1, Math.min(50, Math.floor(Number(customValue) || 1)));
    setCustomValue(String(parsed));
    onUpdateTarget(parsed);
  };

  return (
    <div className="relative">
      {/* Compact Quiet Trigger in Reader Toolbar */}
      <button
        type="button"
        onClick={() => {
          setCustomValue(String(dailyGoal.targetPerDay));
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        title={`Daily Study Goal: ${metrics.todayCount} of ${metrics.target} today · ${metrics.currentStreak}-day streak`}
        className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums active:scale-[0.98] ${
          metrics.todayMet
            ? 'border-app-accent bg-app-accent-soft text-app-accent'
            : 'border-app-hairline text-app-secondary hover:text-app-ink'
        }`}
      >
        <Flame className="w-3.5 h-3.5 shrink-0" />
        <span>
          {metrics.todayCount}/{metrics.target}
        </span>
        <span className="text-stone-400 dark:text-stone-500" aria-hidden="true">
          ·
        </span>
        <span>
          {metrics.currentStreak}d
          <span className="hidden lg:inline"> streak</span>
        </span>
      </button>

      {/* Popover (Desktop) / Slide-Up Bottom Sheet (Mobile) */}
      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[1px] sm:bg-transparent sm:backdrop-blur-none"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Daily Study Goal"
            className="fixed inset-x-0 bottom-0 sm:inset-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 z-50 sm:w-80 rounded-t-3xl sm:rounded-lg bg-app-elevated border-t sm:border border-app-hairline shadow-2xl px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-5 space-y-5 max-h-[85dvh] overflow-y-auto"
          >
            {/* Mobile Drag Handle */}
            <div className="sm:hidden w-10 h-1.5 rounded-full bg-stone-300 dark:bg-stone-700 mx-auto" />

            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-editorial text-lg font-semibold text-app-ink">
                  Daily Study Goal
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  {metrics.todayMet
                    ? 'Today’s study goal is complete.'
                    : `${metrics.target - metrics.todayCount} more ${
                        metrics.target - metrics.todayCount === 1 ? 'Mishnah' : 'Mishnayot'
                      } to reach today’s goal.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 -mr-2 -mt-2 sm:m-0 flex items-center justify-center p-1 text-stone-400 hover:text-app-ink cursor-pointer"
                aria-label="Close daily study goal"
              >
                <X className="w-5 h-5 sm:w-4 sm:h-4" />
              </button>
            </div>

            {/* Today's Progress + Streak Counters */}
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between text-xs tabular-nums">
                <span className="font-medium text-app-ink">
                  Today: {metrics.todayCount} / {metrics.target}
                </span>
                <span className="text-stone-500 dark:text-stone-400">
                  {metrics.currentStreak} day streak
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  Best {metrics.longestStreak}d
                </span>
              </div>
              <div className="h-2 sm:h-1.5 w-full rounded-full bg-app-surface overflow-hidden">
                <div
                  className="h-full transition-all duration-300"
                  style={{ width: `${pct}%`, backgroundColor: 'var(--app-accent)' }}
                />
              </div>
            </div>

            {/* Last 7 Days Cadence */}
            <div className="grid grid-cols-7 gap-1.5 pt-1">
              {metrics.last7Days.map((day) => (
                <div
                  key={day.dateKey}
                  className="flex flex-col items-center gap-1"
                  title={`${day.dayShort} (${day.dateKey}): ${day.count} / ${metrics.target}`}
                >
                  <div
                    className={`w-9 h-9 sm:w-8 sm:h-8 rounded-md border flex items-center justify-center text-xs tabular-nums ${
                      day.met
                        ? 'bg-app-accent border-app-accent'
                        : day.isToday
                        ? 'border-app-accent text-app-ink bg-app-surface'
                        : day.count > 0
                        ? 'border-app-hairline text-app-secondary bg-app-surface'
                        : 'border-app-hairline text-stone-400 dark:text-stone-600'
                    }`}
                  >
                    {day.met ? <Check className="w-3.5 h-3.5" /> : day.count}
                  </div>
                  <span
                    className={`text-[10px] ${
                      day.isToday
                        ? 'font-semibold text-app-ink'
                        : 'text-stone-500 dark:text-stone-400'
                    }`}
                  >
                    {day.dayShort.slice(0, 2)}
                  </span>
                </div>
              ))}
            </div>

            {/* Goal Pace Selector */}
            <div className="pt-3 border-t border-app-hairline space-y-2.5">
              <p className="text-xs font-medium text-stone-600 dark:text-stone-400">
                Mishnayot per day
              </p>
              <div className="grid grid-cols-5 gap-1.5">
                {GOAL_PRESETS.map((preset) => {
                  const active = dailyGoal.targetPerDay === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => handleSelectPreset(preset.value)}
                      title={preset.note}
                      className={`min-h-[44px] sm:min-h-[38px] rounded-md border text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                        active
                          ? 'bg-app-accent border-app-accent'
                          : 'border-app-hairline text-app-secondary hover:bg-stone-200/50 dark:hover:bg-stone-800'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleCustomApply} className="flex items-center gap-2 pt-1">
                <label htmlFor="custom-daily-goal" className="text-xs text-stone-500 dark:text-stone-400 whitespace-nowrap">
                  Custom:
                </label>
                <input
                  id="custom-daily-goal"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={50}
                  value={customValue}
                  onChange={(e) => setCustomValue(e.target.value)}
                  className="w-24 sm:w-20 min-h-[44px] sm:min-h-0 px-3 sm:px-2.5 py-2 sm:py-1.5 text-base sm:text-xs tabular-nums rounded-md bg-app-surface border border-app-hairline text-app-ink focus:outline-none focus:border-app-accent"
                />
                <button
                  type="submit"
                  className="min-h-[44px] sm:min-h-0 px-4 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md border border-app-hairline text-app-ink hover:bg-stone-200/60 dark:hover:bg-stone-800 cursor-pointer"
                >
                  Set
                </button>
              </form>
            </div>

            {onOpenStudyHistory && (
              <div className="pt-2 border-t border-app-hairline">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onOpenStudyHistory();
                  }}
                  className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-md border border-app-hairline text-xs font-medium text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800/70 inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98] cursor-pointer"
                >
                  <BarChart3 className="w-3.5 h-3.5 text-app-accent" />
                  <span>View 30-Day Study History</span>
                </button>
              </div>
            )}

            <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
              Mark any Mishnah as studied (✓) in the Reader or Memorial sheet to update your
              daily progress and streak automatically.
            </p>
          </div>
        </>
      )}
    </div>
  );
};
