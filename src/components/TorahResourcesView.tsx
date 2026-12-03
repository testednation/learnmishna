import React, { useMemo, useState } from 'react';
import { BookOpen, ExternalLink, Headphones } from 'lucide-react';
import {
  AUTHORITATIVE_TORAH_RESOURCES,
  CLASSIC_MEFORSHIM_GUIDE,
  SIX_ORDERS_HALACHIC_MAP,
  type ResourceCategory,
} from '../data/torahResourcesData';
import { TRACTATE_BY_SLUG } from '../services/offlineStore';
import { numberToHebrew } from '../utils/hebrewUtils';

interface TorahResourcesViewProps {
  currentSlug: string;
  currentChapter: number;
  onOpenMishnahInReader: (slug: string, chapter: number, mishnahNumber?: number) => void;
}

const RESOURCE_CATEGORIES: Array<'All' | ResourceCategory> = [
  'All',
  'Audio & Video Shiurim',
  'Classic Texts & Print',
  'Daily Cycles & Chassidus',
  'Halachah & Practical',
];

export const TorahResourcesView: React.FC<TorahResourcesViewProps> = ({
  currentSlug,
  currentChapter,
  onOpenMishnahInReader,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'All' | ResourceCategory>('All');

  const tractate = TRACTATE_BY_SLUG[currentSlug];
  const tractateName =
    tractate?.name ?? currentSlug.replace(/^Mishnah_/, '').replace(/_/g, ' ');

  const filteredResources = useMemo(() => {
    if (categoryFilter === 'All') return AUTHORITATIVE_TORAH_RESOURCES;
    return AUTHORITATIVE_TORAH_RESOURCES.filter((r) => r.category === categoryFilter);
  }, [categoryFilter]);

  const quickStudyPortals = useMemo(
    () => AUTHORITATIVE_TORAH_RESOURCES.slice(0, 5),
    []
  );

  return (
    <div className="space-y-10">
      {/* Contextual Strip for the User's Current Chapter */}
      <section className="p-5 sm:p-6 rounded-lg border border-app-hairline bg-app-surface space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Deep-Links for Your Current Study
            </p>
            <h2 className="mt-1 font-editorial text-xl font-semibold text-app-ink tabular-nums">
              {tractateName} · Chapter {currentChapter}
            </h2>
          </div>
          {tractate?.heName && (
            <span dir="rtl" className="font-hebrew text-xl text-app-accent">
              {tractate.heName} פרק {numberToHebrew(currentChapter)}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {quickStudyPortals.map((res) => (
            <a
              key={res.id}
              href={res.buildChapterUrl(currentSlug, tractateName, currentChapter)}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded-md border border-app-hairline bg-app-canvas hover:border-app-accent text-xs font-medium text-app-ink inline-flex items-center gap-1.5 transition-colors"
            >
              <Headphones className="w-3.5 h-3.5 text-app-accent shrink-0" />
              <span>{res.name.split('·')[0].trim()}</span>
              <ExternalLink className="w-3 h-3 text-stone-400 shrink-0" />
            </a>
          ))}
        </div>
      </section>

      {/* Section 1: Authoritative Torah Portals & Shiurim Directory (1–10) */}
      <section className="space-y-5">
        <div className="space-y-3">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-app-ink">
              1. Authoritative Torah Portals &amp; Shiurim
            </h2>
            <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
              Trusted Orthodox and classical scholarly libraries — each wired directly to your
              current tractate and chapter.
            </p>
          </div>

          <div
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
            role="group"
            aria-label="Filter resources by category"
          >
            {RESOURCE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-app-accent border-transparent'
                    : 'bg-app-surface border-app-hairline text-app-secondary hover:border-app-accent'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-stone-200/80 dark:divide-stone-800 border-t border-b border-app-hairline">
          {filteredResources.map((res) => (
            <article
              key={res.id}
              className="py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="text-xs font-mono text-stone-400 tabular-nums">
                    {String(res.orderNumber).padStart(2, '0')}.
                  </span>
                  <h3 className="font-editorial text-lg font-semibold text-app-ink">
                    {res.name}
                  </h3>
                  {res.hebrewName && (
                    <span dir="rtl" className="font-hebrew text-base text-app-accent">
                      {res.hebrewName}
                    </span>
                  )}
                </div>

                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {res.category}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  {res.organization}
                </p>

                <p className="text-sm text-app-secondary leading-relaxed">{res.summary}</p>
                <p className="text-xs text-stone-500 dark:text-stone-400">{res.highlights}</p>
              </div>

              <div className="flex flex-row sm:flex-col items-center sm:items-end gap-2 shrink-0">
                <a
                  href={res.buildChapterUrl(currentSlug, tractateName, currentChapter)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 text-xs font-medium rounded-md bg-app-accent transition-colors whitespace-nowrap"
                >
                  <span>
                    {tractateName} {currentChapter}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={res.homeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md border border-app-hairline text-app-secondary hover:text-app-ink hover:border-app-accent transition-colors whitespace-nowrap"
                >
                  <span>Visit Home</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Section 2: Classic Commentaries (Meforshim) Reference Guide */}
      <section className="space-y-4">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-app-ink">
            2. Classic Meforshim Guide
          </h2>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            Tap &ldquo;Meforshim &amp; Sources&rdquo; on any Mishnah in the Reader to study
            Bartenura, Rambam, Tosafot Yom Tov, Ikar Tosafot Yom Tov, and Yachin (Tiferet Yisrael)
            inline — automatically cached offline.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CLASSIC_MEFORSHIM_GUIDE.map((m) => (
            <article
              key={m.id}
              className="p-5 rounded-lg border border-app-hairline bg-app-surface space-y-2"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-editorial text-base font-semibold text-app-ink">
                  {m.name}
                </h3>
                <span dir="rtl" className="font-hebrew text-base text-app-accent">
                  {m.hebrewName}
                </span>
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {m.author}
                <span className="mx-1.5" aria-hidden="true">·</span>
                {m.era}
              </p>
              <p className="text-xs sm:text-sm text-app-secondary leading-relaxed">{m.focus}</p>
              <p className="text-xs text-app-ink pt-1">
                <span className="text-stone-500 dark:text-stone-400">Best for: </span>
                {m.bestFor}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Section 3: Six Orders to Talmud, Rambam & Shulchan Aruch Map */}
      <section className="space-y-4">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-app-ink">
            3. Six Orders → Talmud, Rambam &amp; Shulchan Aruch
          </h2>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            How each Seder of the Mishnah connects to Talmud Bavli, Talmud Yerushalmi, Rambam&rsquo;s
            Mishneh Torah, and Shulchan Aruch.
          </p>
        </div>

        <div className="divide-y divide-stone-200/80 dark:divide-stone-800 border-t border-b border-app-hairline">
          {SIX_ORDERS_HALACHIC_MAP.map((row) => (
            <div key={row.orderId} className="py-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-baseline gap-2.5">
                  <h3 className="font-editorial text-lg font-semibold text-app-ink">
                    Seder {row.orderName}
                  </h3>
                  <span dir="rtl" className="font-hebrew text-base text-app-accent">
                    {row.orderHeName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenMishnahInReader(row.starterSlug, 1, 1)}
                  className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-app-hairline bg-app-surface text-app-ink hover:border-app-accent transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-app-accent" />
                  <span>Open {row.starterLabel}</span>
                </button>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                <div>
                  <dt className="text-stone-500 dark:text-stone-400 inline">Talmud Bavli: </dt>
                  <dd className="text-app-ink inline">{row.bavliCoverage}</dd>
                </div>
                <div>
                  <dt className="text-stone-500 dark:text-stone-400 inline">
                    Talmud Yerushalmi:{' '}
                  </dt>
                  <dd className="text-app-ink inline">{row.yerushalmiCoverage}</dd>
                </div>
                <div>
                  <dt className="text-stone-500 dark:text-stone-400 inline">
                    Rambam (Mishneh Torah):{' '}
                  </dt>
                  <dd className="text-app-secondary inline">{row.rambamBooks}</dd>
                </div>
                <div>
                  <dt className="text-stone-500 dark:text-stone-400 inline">Shulchan Aruch: </dt>
                  <dd className="text-app-secondary inline">{row.shulchanAruch}</dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
