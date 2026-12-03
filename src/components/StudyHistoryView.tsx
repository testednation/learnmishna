import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookOpen, Calendar, Check, Flame, TrendingUp } from 'lucide-react';
import { TRACTATE_BY_SLUG } from '../services/offlineStore';
import type { DailyGoalState } from '../types/mishnah';
import { numberToHebrew } from '../utils/hebrewUtils';
import {
  buildStudyHistorySeries,
  computeStreakMetrics,
  GOAL_PRESETS,
  type StudyHistoryDayPoint,
} from '../utils/studyGoal';

interface StudyHistoryViewProps {
  dailyGoal: DailyGoalState;
  onUpdateDailyGoalTarget: (targetPerDay: number) => void;
  onOpenInReader: (slug: string, chapter: number, targetMishnah?: number) => void;
  onGoToReader: () => void;
}

type ChartMode = 'daily' | 'cumulative';
type RangeWindow = 14 | 30;

interface ParsedMishnahRef {
  id: string;
  slug: string;
  tractateName: string;
  tractateHeName: string;
  chapter: number;
  mishnahNumber: number;
}

function parseMishnahId(id: string): ParsedMishnahRef | null {
  const parts = id.split('.');
  if (parts.length !== 3) return null;
  const [slug, chStr, mStr] = parts;
  const chapter = Number(chStr);
  const mishnahNumber = Number(mStr);
  if (!Number.isFinite(chapter) || !Number.isFinite(mishnahNumber)) return null;
  const tractate = TRACTATE_BY_SLUG[slug];
  return {
    id,
    slug,
    tractateName: tractate?.name ?? slug.replace(/^Mishnah_/, '').replace(/_/g, ' '),
    tractateHeName: tractate?.heName ?? '',
    chapter,
    mishnahNumber,
  };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: StudyHistoryDayPoint }>;
  chartMode: ChartMode;
}

const HistoryTooltip: React.FC<CustomTooltipProps> = ({ active, payload, chartMode }) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  const statusText = point.met
    ? 'Daily goal met'
    : point.count > 0
    ? `${point.target - point.count} short of goal`
    : 'No study logged';

  return (
    <div className="rounded-lg bg-app-elevated border border-app-hairline shadow-lg px-3.5 py-2.5 text-xs space-y-1 min-w-[168px]">
      <p className="font-semibold text-app-ink">
        {point.fullLabel}
        {point.isToday ? ' (Today)' : ''}
      </p>
      <div className="flex items-baseline justify-between gap-4 tabular-nums">
        <span className="text-stone-500 dark:text-stone-400">
          {chartMode === 'daily' ? 'Studied' : 'Cumulative'}
        </span>
        <span className="font-semibold text-app-ink">
          {chartMode === 'daily'
            ? `${point.count} ${point.count === 1 ? 'Mishnah' : 'Mishnayot'}`
            : `${point.cumulative} total`}
        </span>
      </div>
      {chartMode === 'cumulative' && (
        <div className="flex items-baseline justify-between gap-4 tabular-nums">
          <span className="text-stone-500 dark:text-stone-400">That day</span>
          <span className="text-app-secondary">
            {point.count} / {point.target} goal
          </span>
        </div>
      )}
      <div className="flex items-center justify-between gap-3 pt-1 border-t border-app-hairline text-[11px]">
        <span className={point.met ? 'text-app-accent font-medium' : 'text-stone-500 dark:text-stone-400'}>
          {statusText}
        </span>
        {point.count > 0 && (
          <span className="text-stone-400 dark:text-stone-500">Click to inspect</span>
        )}
      </div>
    </div>
  );
};

export const StudyHistoryView: React.FC<StudyHistoryViewProps> = ({
  dailyGoal,
  onUpdateDailyGoalTarget,
  onOpenInReader,
  onGoToReader,
}) => {
  const [rangeWindow, setRangeWindow] = useState<RangeWindow>(30);
  const [chartMode, setChartMode] = useState<ChartMode>('daily');
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const streakMetrics = useMemo(() => computeStreakMetrics(dailyGoal), [dailyGoal]);
  const historySummary = useMemo(
    () => buildStudyHistorySeries(dailyGoal, rangeWindow),
    [dailyGoal, rangeWindow]
  );

  const yMaxDaily = useMemo(() => {
    const highest = Math.max(
      historySummary.target + 1,
      ...historySummary.days.map((d) => d.count)
    );
    return Math.max(4, Math.ceil(highest / 2) * 2);
  }, [historySummary]);

  const selectedDay = useMemo(() => {
    if (!selectedDateKey) return null;
    return historySummary.days.find((d) => d.dateKey === selectedDateKey) ?? null;
  }, [historySummary.days, selectedDateKey]);

  const recentActiveDays = useMemo(
    () => [...historySummary.days].reverse().filter((d) => d.count > 0),
    [historySummary.days]
  );

  const handleSelectDay = (dateKey: string) => {
    setSelectedDateKey((prev) => (prev === dateKey ? null : dateKey));
  };

  return (
    <div className="space-y-8">
      {/* Top 4-Metric Editorial Summary Strip */}
      <section
        aria-label="Study streak and 30-day summary"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        <div className="p-4 sm:p-5 rounded-lg border border-app-hairline bg-app-surface space-y-1">
          <p className="text-xs text-stone-500 dark:text-stone-400">Current Streak</p>
          <p className="font-editorial text-2xl sm:text-3xl font-semibold text-app-ink tabular-nums">
            {streakMetrics.currentStreak}{' '}
            <span className="text-sm font-sans font-normal text-stone-500 dark:text-stone-400">
              {streakMetrics.currentStreak === 1 ? 'day' : 'days'}
            </span>
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
            Longest streak: {streakMetrics.longestStreak}d
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-lg border border-app-hairline bg-app-surface space-y-1">
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Last {rangeWindow} Days
          </p>
          <p className="font-editorial text-2xl sm:text-3xl font-semibold text-app-ink tabular-nums">
            {historySummary.totalStudied}
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
            {historySummary.dailyAverage} Mishnayot / day avg
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-lg border border-app-hairline bg-app-surface space-y-1">
          <p className="text-xs text-stone-500 dark:text-stone-400">Daily Goals Met</p>
          <p className="font-editorial text-2xl sm:text-3xl font-semibold text-app-ink tabular-nums">
            {historySummary.goalMetDays}{' '}
            <span className="text-sm font-sans font-normal text-stone-500 dark:text-stone-400">
              / {rangeWindow}d
            </span>
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
            {historySummary.consistencyPercent}% consistency · {historySummary.activeDays} active
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-lg border border-app-hairline bg-app-surface space-y-1">
          <p className="text-xs text-stone-500 dark:text-stone-400">Today&rsquo;s Pace</p>
          <p className="font-editorial text-2xl sm:text-3xl font-semibold text-app-ink tabular-nums">
            {streakMetrics.todayCount}{' '}
            <span className="text-sm font-sans font-normal text-stone-500 dark:text-stone-400">
              / {streakMetrics.target}
            </span>
          </p>
          <p
            className={`text-xs tabular-nums ${
              streakMetrics.todayMet
                ? 'text-app-accent font-medium'
                : 'text-stone-500 dark:text-stone-400'
            }`}
          >
            {streakMetrics.todayMet
              ? 'Goal complete today'
              : `${streakMetrics.target - streakMetrics.todayCount} more to keep streak`}
          </p>
        </div>
      </section>

      {/* Main Recharts Visualization Panel */}
      <section className="p-5 sm:p-6 rounded-lg border border-app-hairline bg-app-elevated space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-app-ink text-balance">
              {rangeWindow}-Day Study History
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {chartMode === 'daily'
                ? `Daily Mishnayot studied vs. your ${historySummary.target}/day goal line.`
                : `Cumulative Mishnayot completed over the last ${rangeWindow} days.`}
              {historySummary.bestDay && (
                <>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span className="tabular-nums">
                    Best day: {historySummary.bestDay.count} ({historySummary.bestDay.fullLabel})
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Window Toggle: 14d / 30d */}
            <div
              className="inline-flex items-center p-0.5 rounded-md bg-app-surface border border-app-hairline"
              role="group"
              aria-label="Date range"
            >
              {([14, 30] as RangeWindow[]).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setRangeWindow(days)}
                  className={`min-h-[38px] sm:min-h-0 px-3 sm:px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                    rangeWindow === days
                      ? 'bg-app-elevated text-app-ink shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-app-ink'
                  }`}
                >
                  {days} Days
                </button>
              ))}
            </div>

            {/* Chart Type Toggle: Daily Bars / Cumulative Trend */}
            <div
              className="inline-flex items-center p-0.5 rounded-md bg-app-surface border border-app-hairline"
              role="group"
              aria-label="Chart view"
            >
              <button
                type="button"
                onClick={() => setChartMode('daily')}
                className={`min-h-[38px] sm:min-h-0 px-3 sm:px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartMode === 'daily'
                    ? 'bg-app-elevated text-app-ink shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-app-ink'
                }`}
              >
                Daily
              </button>
              <button
                type="button"
                onClick={() => setChartMode('cumulative')}
                className={`min-h-[38px] sm:min-h-0 px-3 sm:px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartMode === 'cumulative'
                    ? 'bg-app-elevated text-app-ink shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-app-ink'
                }`}
              >
                Cumulative
              </button>
            </div>
          </div>
        </div>

        {/* Chart Canvas */}
        <div className="w-full h-[260px] sm:h-[300px]" aria-label={`${rangeWindow}-day study chart`}>
          <ResponsiveContainer width="100%" height="100%">
            {chartMode === 'daily' ? (
              <BarChart
                data={historySummary.days}
                margin={{ top: 14, right: 12, left: -18, bottom: 4 }}
                onClick={(state) => {
                  const activeLabel = state?.activeLabel;
                  if (typeof activeLabel === 'string') {
                    const matched = historySummary.days.find((d) => d.shortLabel === activeLabel);
                    if (matched) handleSelectDay(matched.dateKey);
                  }
                }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--app-hairline)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fontSize: 11, fill: 'var(--app-secondary)' }}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--app-hairline)' }}
                  interval={rangeWindow === 30 ? 4 : 1}
                  minTickGap={16}
                />
                <YAxis
                  allowDecimals={false}
                  domain={[0, yMaxDaily]}
                  tick={{ fontSize: 11, fill: 'var(--app-secondary)' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'var(--app-accent-soft)', opacity: 0.45 }}
                  content={<HistoryTooltip chartMode="daily" />}
                />
                <ReferenceLine
                  y={historySummary.target}
                  stroke="var(--app-accent)"
                  strokeDasharray="4 4"
                  strokeOpacity={0.75}
                  label={{
                    value: `Goal (${historySummary.target})`,
                    position: 'insideTopRight',
                    fill: 'var(--app-accent)',
                    fontSize: 11,
                  }}
                />
                <Bar
                  dataKey="count"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={rangeWindow === 30 ? 18 : 28}
                  className="cursor-pointer"
                >
                  {historySummary.days.map((entry) => {
                    const isSelected = selectedDateKey === entry.dateKey;
                    const fill = entry.met
                      ? 'var(--app-accent)'
                      : entry.count > 0
                      ? 'var(--app-accent)'
                      : 'var(--app-hairline)';
                    const fillOpacity = entry.met ? 1 : entry.count > 0 ? 0.42 : 0.65;
                    return (
                      <Cell
                        key={entry.dateKey}
                        fill={fill}
                        fillOpacity={fillOpacity}
                        stroke={isSelected ? 'var(--app-ink)' : 'none'}
                        strokeWidth={isSelected ? 1.5 : 0}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            ) : (
              <AreaChart
                data={historySummary.days}
                margin={{ top: 14, right: 12, left: -18, bottom: 4 }}
                onClick={(state) => {
                  const activeLabel = state?.activeLabel;
                  if (typeof activeLabel === 'string') {
                    const matched = historySummary.days.find((d) => d.shortLabel === activeLabel);
                    if (matched) handleSelectDay(matched.dateKey);
                  }
                }}
              >
                <defs>
                  <linearGradient id="mishnahStudyFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--app-accent)" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="var(--app-accent)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke="var(--app-hairline)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fontSize: 11, fill: 'var(--app-secondary)' }}
                  tickLine={false}
                  axisLine={{ stroke: 'var(--app-hairline)' }}
                  interval={rangeWindow === 30 ? 4 : 1}
                  minTickGap={16}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: 'var(--app-secondary)' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<HistoryTooltip chartMode="cumulative" />} />
                <Area
                  type="monotone"
                  dataKey="cumulative"
                  stroke="var(--app-accent)"
                  strokeWidth={2}
                  fill="url(#mishnahStudyFill)"
                  activeDot={{ r: 5, fill: 'var(--app-accent)', stroke: 'var(--app-elevated)', strokeWidth: 2 }}
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Quiet Inline Legend + Daily Goal Pace Controls */}
        <div className="pt-4 border-t border-app-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {chartMode === 'daily' ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-xs"
                  style={{ backgroundColor: 'var(--app-accent)' }}
                  aria-hidden="true"
                />
                <span>Goal met ({historySummary.target}+)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-xs opacity-40"
                  style={{ backgroundColor: 'var(--app-accent)' }}
                  aria-hidden="true"
                />
                <span>Studied below goal</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-4 border-t border-dashed"
                  style={{ borderColor: 'var(--app-accent)' }}
                  aria-hidden="true"
                />
                <span>Daily target</span>
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
              <TrendingUp className="w-3.5 h-3.5 text-app-accent" />
              <span>Running total of Mishnayot marked studied over {rangeWindow} days</span>
            </div>
          )}

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs text-stone-500 dark:text-stone-400 mr-1">Daily goal:</span>
            {GOAL_PRESETS.map((p) => (
              <button
                key={`hist-goal-${p.value}`}
                type="button"
                onClick={() => onUpdateDailyGoalTarget(p.value)}
                className={`min-h-[44px] sm:min-h-[32px] px-3 sm:px-2.5 rounded border text-xs font-medium tabular-nums cursor-pointer transition-colors active:scale-95 ${
                  dailyGoal.targetPerDay === p.value
                    ? 'bg-app-accent border-app-accent'
                    : 'border-app-hairline text-app-secondary hover:bg-stone-200/50 dark:hover:bg-stone-800'
                }`}
              >
                {p.label}/day
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Selected Day Inspection OR Recent Study Log / Empty State */}
      {historySummary.totalStudied === 0 ? (
        <section className="py-10 px-6 text-center space-y-3 rounded-lg border border-app-hairline bg-app-surface">
          <Flame className="w-6 h-6 mx-auto text-app-accent" />
          <h3 className="font-editorial text-lg font-semibold text-app-ink">
            Start Building Your Study Streak
          </h3>
          <p className="text-sm text-stone-600 dark:text-stone-400 max-w-md mx-auto leading-relaxed">
            No Mishnayot have been marked studied in the last {rangeWindow} days yet. Mark any
            Mishnah as studied in the Reader or Memorial sheet and your 30-day history chart will
            update automatically.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={onGoToReader}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-app-accent active:scale-[0.98] transition-transform cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Open Reader</span>
            </button>
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-app-accent" />
              <h3 className="font-editorial text-lg font-semibold text-app-ink">
                {selectedDay
                  ? `Studied on ${selectedDay.fullLabel}`
                  : `Recent Study Log (Last ${rangeWindow} Days)`}
              </h3>
            </div>
            {selectedDay && (
              <button
                type="button"
                onClick={() => setSelectedDateKey(null)}
                className="min-h-[40px] sm:min-h-0 px-2.5 py-1 text-xs font-medium text-app-accent hover:underline cursor-pointer"
              >
                Show all recent days
              </button>
            )}
          </div>

          {selectedDay ? (
            selectedDay.mishnahIds.length === 0 ? (
              <p className="text-sm text-stone-500 dark:text-stone-400 py-4 border-t border-app-hairline">
                No Mishnayot were recorded on {selectedDay.fullLabel}.
              </p>
            ) : (
              <div className="divide-y divide-stone-200/80 dark:divide-stone-800 border-t border-b border-app-hairline">
                {selectedDay.mishnahIds.map((mId) => {
                  const parsed = parseMishnahId(mId);
                  if (!parsed) return null;
                  return (
                    <div
                      key={`${selectedDay.dateKey}-${mId}`}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-baseline gap-2.5 min-w-0">
                        <span className="text-sm font-medium text-app-ink truncate">
                          {parsed.tractateName} {parsed.chapter}:{parsed.mishnahNumber}
                        </span>
                        {parsed.tractateHeName && (
                          <span className="font-hebrew text-base text-stone-500 dark:text-stone-400 shrink-0">
                            {parsed.tractateHeName} {numberToHebrew(parsed.chapter)}:
                            {numberToHebrew(parsed.mishnahNumber)}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenInReader(parsed.slug, parsed.chapter, parsed.mishnahNumber)
                        }
                        className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-app-hairline text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800 active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Open</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="divide-y divide-stone-200/80 dark:divide-stone-800 border-t border-b border-app-hairline">
              {recentActiveDays.slice(0, 10).map((day) => {
                const parsedRefs = day.mishnahIds
                  .map(parseMishnahId)
                  .filter((r): r is ParsedMishnahRef => r !== null);

                return (
                  <div
                    key={day.dateKey}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <button
                          type="button"
                          onClick={() => handleSelectDay(day.dateKey)}
                          className="font-semibold text-app-ink hover:text-app-accent transition-colors cursor-pointer"
                        >
                          {day.fullLabel}
                          {day.isToday ? ' · Today' : ''}
                        </button>
                        <span className="text-stone-400" aria-hidden="true">
                          ·
                        </span>
                        <span
                          className={`text-xs tabular-nums inline-flex items-center gap-1 ${
                            day.met
                              ? 'text-app-accent font-medium'
                              : 'text-stone-500 dark:text-stone-400'
                          }`}
                        >
                          {day.met && <Check className="w-3.5 h-3.5" />}
                          <span>
                            {day.count} {day.count === 1 ? 'Mishnah' : 'Mishnayot'}
                            {day.met ? ' (Goal met)' : ''}
                          </span>
                        </span>
                      </div>

                      {parsedRefs.length > 0 && (
                        <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                          {parsedRefs
                            .slice(0, 4)
                            .map((r) => `${r.tractateName} ${r.chapter}:${r.mishnahNumber}`)
                            .join(' · ')}
                          {parsedRefs.length > 4 ? ` · +${parsedRefs.length - 4} more` : ''}
                        </p>
                      )}
                    </div>

                    {parsedRefs[0] && (
                      <button
                        type="button"
                        onClick={() => handleSelectDay(day.dateKey)}
                        className="self-start sm:self-center min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md border border-app-hairline text-app-secondary hover:text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Inspect Day
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
