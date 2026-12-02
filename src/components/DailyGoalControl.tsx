import React, { useMemo, useState } from 'react';
import { Check, Flame, X } from 'lucide-react';
import type { DailyGoalState } from '../types/mishnah';
import { computeStreakMetrics, GOAL_PRESETS } from '../utils/studyGoal';

interface DailyGoalControlProps {
  dailyGoal: DailyGoalState;
  onUpdateTarget: (targetPerDay: number) => void;
}

export const DailyGoalControl: React.FC<DailyGoalControlProps> = ({
  dailyGoal,
  onUpdateTarget,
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
        className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
          metrics.todayMet
            ? 'border-[#1E3A5F] dark:border-[#7DA5D8] bg-[#1E3A5F]/10 dark:bg-[#7DA5D8]/15 text-[#1E3A5F] dark:text-[#7DA5D8]'
            : 'border-stone-300/80 dark:border-stone-700/80 text-stone-700 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#EFECE6]'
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

      {/* Popover (Desktop) / Sheet Modal (Mobile) */}
      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/30 sm:bg-transparent"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Daily Study Goal"
            className="fixed inset-x-3 bottom-16 sm:inset-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 z-50 sm:w-80 rounded-lg bg-[#FBF9F5] dark:bg-[#1C1917] border border-stone-200 dark:border-stone-800 shadow-2xl p-5 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-editorial text-lg font-semibold text-[#1C1917] dark:text-[#EFECE6]">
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
                className="p-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 cursor-pointer"
                aria-label="Close daily study goal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Today's Progress + Streak Counters */}
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between text-xs tabular-nums">
                <span className="font-medium text-[#1C1917] dark:text-[#EFECE6]">
                  Today: {metrics.todayCount} / {metrics.target}
                </span>
                <span className="text-stone-500 dark:text-stone-400">
                  {metrics.currentStreak} day streak
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  Best {metrics.longestStreak}d
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                <div
                  className="h-full bg-[#1E3A5F] dark:bg-[#7DA5D8] transition-all duration-300"
                  style={{ width: `${pct}%` }}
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
                    className={`w-8 h-8 rounded-md border flex items-center justify-center text-xs tabular-nums ${
                      day.met
                        ? 'bg-[#1E3A5F] dark:bg-[#2C4F7C] border-[#1E3A5F] dark:border-[#2C4F7C] text-[#FBF9F5]'
                        : day.isToday
                        ? 'border-[#1E3A5F] dark:border-[#7DA5D8] text-[#1C1917] dark:text-[#EFECE6] bg-[#F4F0E8] dark:bg-[#26221E]'
                        : day.count > 0
                        ? 'border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 bg-stone-200/50 dark:bg-stone-800/70'
                        : 'border-stone-200 dark:border-stone-800 text-stone-400 dark:text-stone-600'
                    }`}
                  >
                    {day.met ? <Check className="w-3.5 h-3.5" /> : day.count}
                  </div>
                  <span
                    className={`text-[10px] ${
                      day.isToday
                        ? 'font-semibold text-[#1C1917] dark:text-[#EFECE6]'
                        : 'text-stone-500 dark:text-stone-400'
                    }`}
                  >
                    {day.dayShort.slice(0, 2)}
                  </span>
                </div>
              ))}
            </div>

            {/* Goal Pace Selector */}
            <div className="pt-3 border-t border-stone-200 dark:border-stone-800 space-y-2.5">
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
                      className={`min-h-[38px] rounded-md border text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1E3A5F] dark:bg-[#2C4F7C] border-[#1E3A5F] dark:border-[#2C4F7C] text-[#FBF9F5]'
                          : 'border-stone-300/80 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-200/50 dark:hover:bg-stone-800'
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
                  min={1}
                  max={50}
                  value={customValue}
                  onChange={(e) => setCustomValue(e.target.value)}
                  className="w-20 px-2.5 py-1.5 text-xs tabular-nums rounded-md bg-[#F4F0E8]/70 dark:bg-[#141210] border border-stone-300 dark:border-stone-700 text-[#1C1917] dark:text-[#EFECE6] focus:outline-none focus:border-[#1E3A5F] dark:focus:border-[#7DA5D8]"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 cursor-pointer"
                >
                  Set
                </button>
              </form>
            </div>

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
