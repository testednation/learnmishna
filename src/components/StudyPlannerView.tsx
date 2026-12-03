import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Calendar, Check, Plus, Trash2 } from 'lucide-react';
import { ALL_TRACTATES, MISHNAH_ORDERS, TRACTATE_BY_SLUG } from '../services/offlineStore';
import type { StudyPlan, StudyPlanScopeType } from '../types/mishnah';
import { numberToHebrew } from '../utils/hebrewUtils';
import {
  dateKeyFromOffset,
  evaluateStudyPlan,
  getMishnahYomitForDate,
  getPerekYomiForDate,
} from '../utils/studySchedules';

interface StudyPlannerViewProps {
  studiedIds: Set<string>;
  studyPlans: StudyPlan[];
  onCreatePlan: (plan: Omit<StudyPlan, 'id' | 'createdAt'>) => void;
  onDeletePlan: (id: string) => void;
  onOpenInReader: (slug: string, chapter: number, targetMishnah?: number) => void;
}

const DATE_PRESETS = [
  { label: 'Shloshim (30d)', days: 30 },
  { label: '90 Days', days: 90 },
  { label: 'Yahrzeit (11 mo)', days: 330 },
  { label: '1 Year', days: 365 },
];

export const StudyPlannerView: React.FC<StudyPlannerViewProps> = ({
  studiedIds,
  studyPlans,
  onCreatePlan,
  onDeletePlan,
  onOpenInReader,
}) => {
  const mishnahYomit = useMemo(() => getMishnahYomitForDate(), []);
  const perekYomi = useMemo(() => getPerekYomiForDate(), []);

  const [showBuilder, setShowBuilder] = useState(studyPlans.length === 0);
  const [scopeType, setScopeType] = useState<StudyPlanScopeType>('tractate');
  const [scopeId, setScopeId] = useState<string>('Pirkei_Avot');
  const [targetDate, setTargetDate] = useState<string>(() => dateKeyFromOffset(30));
  const [customTitle, setCustomTitle] = useState('');

  const perekStudiedCount = useMemo(() => {
    let count = 0;
    for (let m = 1; m <= perekYomi.mishnayotCount; m++) {
      if (studiedIds.has(`${perekYomi.sefariaSlug}.${perekYomi.chapter}.${m}`)) count++;
    }
    return count;
  }, [perekYomi, studiedIds]);

  const evaluatedPlans = useMemo(
    () => studyPlans.map((plan) => evaluateStudyPlan(plan, studiedIds)),
    [studyPlans, studiedIds]
  );

  const previewEval = useMemo(() => {
    const resolvedScopeId =
      scopeType === 'shas'
        ? 'all'
        : scopeType === 'order'
        ? MISHNAH_ORDERS.some((o) => o.id === scopeId)
          ? scopeId
          : MISHNAH_ORDERS[0].id
        : TRACTATE_BY_SLUG[scopeId]
        ? scopeId
        : ALL_TRACTATES[0].sefariaSlug;

    return evaluateStudyPlan(
      {
        id: 'preview',
        title: customTitle.trim() || 'Preview',
        scopeType,
        scopeId: resolvedScopeId,
        targetDate,
        createdAt: Date.now(),
      },
      studiedIds
    );
  }, [scopeType, scopeId, targetDate, customTitle, studiedIds]);

  const handleScopeTypeChange = (nextType: StudyPlanScopeType) => {
    setScopeType(nextType);
    if (nextType === 'shas') {
      setScopeId('all');
    } else if (nextType === 'order') {
      setScopeId('moed');
    } else {
      setScopeId('Pirkei_Avot');
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetDate) return;
    const defaultTitle =
      scopeType === 'shas'
        ? 'Complete Shas Mishnayot Siyum'
        : scopeType === 'order'
        ? `${MISHNAH_ORDERS.find((o) => o.id === scopeId)?.fullName ?? 'Seder'} Siyum`
        : `${TRACTATE_BY_SLUG[scopeId]?.name ?? 'Tractate'} Study Plan`;

    onCreatePlan({
      title: customTitle.trim() || defaultTitle,
      scopeType,
      scopeId: scopeType === 'shas' ? 'all' : scopeId,
      targetDate,
    });
    setCustomTitle('');
    setShowBuilder(false);
  };

  return (
    <div className="space-y-8">
      {/* Daily Cycles: Mishnah Yomit & Perek Yomi */}
      <section className="space-y-3">
        <div>
          <h2 className="font-editorial text-xl font-semibold text-app-ink">
            Today&rsquo;s Daily Cycles
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
            Calculated locally offline — tap any selection to open directly in the Reader.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {/* Card 1: Mishnah Yomit */}
          <div className="p-5 rounded-lg border border-app-hairline bg-app-surface flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-editorial text-lg font-semibold text-app-ink">
                  Mishnah Yomit
                </h3>
                <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  Cycle {mishnahYomit.cycleNumber} · Day {mishnahYomit.dayInCycle}
                </span>
              </div>

              <div className="divide-y divide-stone-200/70 dark:divide-stone-800 border-t border-b border-app-hairline">
                {mishnahYomit.items.map((item) => {
                  const done = studiedIds.has(item.mishnahId);
                  return (
                    <button
                      key={item.mishnahId}
                      type="button"
                      onClick={() =>
                        onOpenInReader(item.sefariaSlug, item.chapter, item.mishnahNumber)
                      }
                      className="w-full min-h-[44px] py-2.5 flex items-center justify-between gap-3 text-left hover:text-app-accent transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                            done
                              ? 'bg-app-accent border-transparent'
                              : 'border-stone-300 dark:border-stone-700'
                          }`}
                          aria-hidden="true"
                        >
                          {done && <Check className="w-3 h-3" />}
                        </span>
                        <div className="min-w-0">
                          <span className="text-sm font-medium text-app-ink group-hover:text-app-accent block truncate tabular-nums">
                            {item.tractateName} {item.chapter}:{item.mishnahNumber}
                          </span>
                          <span className="text-[11px] text-stone-500 dark:text-stone-400">
                            Seder {item.orderName}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span dir="rtl" className="font-hebrew text-sm text-app-secondary">
                          {item.tractateHeName} {numberToHebrew(item.chapter)}:
                          {numberToHebrew(item.mishnahNumber)}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-app-accent" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const nextItem =
                  mishnahYomit.items.find((i) => !studiedIds.has(i.mishnahId)) ??
                  mishnahYomit.items[0];
                onOpenInReader(nextItem.sefariaSlug, nextItem.chapter, nextItem.mishnahNumber);
              }}
              className="min-h-[44px] sm:min-h-0 w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-app-accent transition-colors active:scale-[0.98] cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Study Today&rsquo;s Mishnah Yomit</span>
            </button>
          </div>

          {/* Card 2: Perek Yomi */}
          <div className="p-5 rounded-lg border border-app-hairline bg-app-surface flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-editorial text-lg font-semibold text-app-ink">
                  Perek Yomi
                </h3>
                <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  Chapter {perekYomi.dayInCycle} of {perekYomi.totalChapters}
                </span>
              </div>

              <div className="py-2 space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-editorial text-base font-semibold text-app-ink tabular-nums">
                    {perekYomi.tractateName} · Chapter {perekYomi.chapter}
                  </p>
                  <span dir="rtl" className="font-hebrew text-base text-app-accent">
                    {perekYomi.tractateHeName} פרק {numberToHebrew(perekYomi.chapter)}
                  </span>
                </div>
                <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  Seder {perekYomi.orderName} · {perekStudiedCount} of {perekYomi.mishnayotCount}{' '}
                  Mishnayot studied
                </p>
                <div className="h-1.5 w-full rounded-full bg-app-canvas overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round((perekStudiedCount / Math.max(1, perekYomi.mishnayotCount)) * 100)
                      )}%`,
                      backgroundColor: 'var(--app-accent)',
                    }}
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenInReader(perekYomi.sefariaSlug, perekYomi.chapter, 1)}
              className="min-h-[44px] sm:min-h-0 w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-md border border-app-hairline bg-app-canvas text-app-ink hover:border-app-accent transition-colors active:scale-[0.98] cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Study Chapter {perekYomi.chapter}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Custom Siyum & Study Plans */}
      <section className="space-y-4 pt-6 border-t border-app-hairline">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-app-ink">
              Custom Siyum &amp; Study Plans
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Set a target date for a Tractate, Order, or Shas — tracks your daily pace automatically.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowBuilder((v) => !v)}
            className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-1.5 text-xs font-medium rounded-md border border-app-hairline bg-app-surface text-app-ink hover:border-app-accent transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showBuilder ? 'Hide Planner Form' : 'New Siyum Plan'}</span>
          </button>
        </div>

        {/* Creation Form */}
        {showBuilder && (
          <form
            onSubmit={handleCreateSubmit}
            className="p-5 rounded-lg border border-app-hairline bg-app-surface space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Scope Type */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-app-secondary block">
                  Study Scope
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'tractate', label: 'Tractate' },
                      { id: 'order', label: 'Order' },
                      { id: 'shas', label: 'Full Shas' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleScopeTypeChange(opt.id)}
                      className={`min-h-[44px] sm:min-h-0 py-2 sm:py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        scopeType === opt.id
                          ? 'bg-app-accent border-transparent'
                          : 'bg-app-canvas border-app-hairline text-app-secondary hover:border-app-accent'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Target Tractate or Order */}
              {scopeType !== 'shas' && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="plan-scope-select"
                    className="text-xs font-medium text-app-secondary block"
                  >
                    {scopeType === 'order' ? 'Choose Order (Seder)' : 'Choose Tractate'}
                  </label>
                  <select
                    id="plan-scope-select"
                    value={scopeId}
                    onChange={(e) => setScopeId(e.target.value)}
                    className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 sm:py-1.5 text-base sm:text-xs rounded-md bg-app-canvas border border-app-hairline text-app-ink focus:outline-none focus:border-app-accent"
                  >
                    {scopeType === 'order'
                      ? MISHNAH_ORDERS.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.fullName} ({o.tractates.reduce((s, t) => s + t.mishnayotCount, 0)}{' '}
                            Mishnayot)
                          </option>
                        ))
                      : MISHNAH_ORDERS.map((o) => (
                          <optgroup key={o.id} label={o.fullName}>
                            {o.tractates.map((t) => (
                              <option key={t.sefariaSlug} value={t.sefariaSlug}>
                                {t.name} ({t.mishnayotCount} Mishnayot)
                              </option>
                            ))}
                          </optgroup>
                        ))}
                  </select>
                </div>
              )}

              {/* Target Completion Date */}
              <div className="space-y-1.5">
                <label
                  htmlFor="plan-target-date"
                  className="text-xs font-medium text-app-secondary block"
                >
                  Target Siyum Date
                </label>
                <input
                  id="plan-target-date"
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  required
                  className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 sm:py-1.5 text-base sm:text-xs rounded-md bg-app-canvas border border-app-hairline text-app-ink focus:outline-none focus:border-app-accent tabular-nums"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {DATE_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setTargetDate(dateKeyFromOffset(preset.days))}
                      className="min-h-[34px] sm:min-h-0 px-2 py-1 text-[11px] rounded border border-app-hairline bg-app-canvas text-stone-600 dark:text-stone-400 hover:border-app-accent hover:text-app-ink cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Plan Title */}
              <div className="space-y-1.5">
                <label
                  htmlFor="plan-title-input"
                  className="text-xs font-medium text-app-secondary block"
                >
                  Plan Name (Optional)
                </label>
                <input
                  id="plan-title-input"
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g. Shloshim Siyum or Pirkei Avot Cycle"
                  className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 sm:py-1.5 text-base sm:text-xs rounded-md bg-app-canvas border border-app-hairline text-app-ink placeholder:text-stone-400 focus:outline-none focus:border-app-accent"
                />
              </div>
            </div>

            {/* Live Pace Preview + Submit */}
            <div className="pt-3 border-t border-app-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-app-secondary tabular-nums">
                <span className="font-semibold text-app-ink">
                  {previewEval.remainingCount.toLocaleString()}
                </span>{' '}
                Mishnayot remaining ·{' '}
                <span className="font-semibold text-app-accent">
                  {previewEval.requiredPerDay} / day
                </span>{' '}
                over {previewEval.daysRemaining} days
              </p>
              <button
                type="submit"
                className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-app-accent transition-colors active:scale-[0.98] cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Save Study Plan</span>
              </button>
            </div>
          </form>
        )}

        {/* Active Study Plans */}
        {evaluatedPlans.length === 0 ? (
          !showBuilder && (
            <div className="py-12 px-5 text-center space-y-3 border border-app-hairline rounded-lg bg-app-surface/40">
              <Calendar className="w-7 h-7 mx-auto text-stone-400" />
              <p className="font-editorial text-lg font-semibold text-app-ink">
                No Custom Siyum Plans Yet
              </p>
              <p className="text-sm text-stone-500 dark:text-stone-400 max-w-md mx-auto">
                Create a study schedule for any Tractate, Seder, or the complete Six Orders and
                track your required daily pace automatically.
              </p>
            </div>
          )
        ) : (
          <div className="space-y-3">
            {evaluatedPlans.map((ev) => (
              <article
                key={ev.plan.id}
                className="p-5 rounded-lg border border-app-hairline bg-app-surface space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <h3 className="font-editorial text-lg font-semibold text-app-ink truncate">
                      {ev.plan.title}
                    </h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                      {ev.scopeLabel}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      Target {ev.plan.targetDate}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {ev.status === 'completed'
                        ? 'Siyum Complete'
                        : ev.status === 'overdue'
                        ? 'Past target date'
                        : `${ev.daysRemaining} ${ev.daysRemaining === 1 ? 'day' : 'days'} left`}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeletePlan(ev.plan.id)}
                    className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-md flex items-center justify-center text-stone-400 hover:text-red-700 dark:hover:text-red-400 cursor-pointer shrink-0"
                    aria-label={`Delete ${ev.plan.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-app-ink font-medium">
                      {ev.studiedCount.toLocaleString()} / {ev.totalMishnayot.toLocaleString()}{' '}
                      Mishnayot ({ev.percentComplete}%)
                    </span>
                    <span className="text-app-accent font-medium">
                      {ev.status === 'completed'
                        ? 'Mazal Tov!'
                        : `${ev.requiredPerDay} Mishnayot / day needed`}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-app-canvas overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, ev.percentComplete)}%`,
                        backgroundColor: 'var(--app-accent)',
                      }}
                    />
                  </div>
                </div>

                {/* Continue Action */}
                {ev.nextUnstudied && (
                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenInReader(
                          ev.nextUnstudied!.sefariaSlug,
                          ev.nextUnstudied!.chapter,
                          ev.nextUnstudied!.mishnahNumber
                        )
                      }
                      className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-3.5 py-2 sm:py-1.5 text-xs font-medium rounded-md bg-app-accent transition-colors active:scale-[0.98] cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span className="tabular-nums">
                        Continue: {ev.nextUnstudied.tractateName} {ev.nextUnstudied.chapter}:
                        {ev.nextUnstudied.mishnahNumber}
                      </span>
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
