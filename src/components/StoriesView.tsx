import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  ExternalLink,
  Search,
  Share2,
  X,
} from 'lucide-react';
import {
  MISHNAH_STORIES,
  STORY_CATEGORIES,
  STORY_SOURCES,
} from '../data/mishnahStories';
import type { MishnahStory, SharePayload, StoryCategory } from '../types/mishnah';
import { numberToHebrew } from '../utils/hebrewUtils';
import { TorahResourcesView } from './TorahResourcesView';

interface StoriesViewProps {
  savedStoryIds: Set<string>;
  highlightedStoryId?: string | null;
  currentSlug?: string;
  currentChapter?: number;
  onToggleSaveStory: (storyId: string) => void;
  onOpenMishnahInReader: (slug: string, chapter: number, mishnahNumber?: number) => void;
  onShare: (payload: SharePayload) => void;
}

export const StoriesView: React.FC<StoriesViewProps> = ({
  savedStoryIds,
  highlightedStoryId,
  currentSlug = 'Mishnah_Berakhot',
  currentChapter = 1,
  onToggleSaveStory,
  onOpenMishnahInReader,
  onShare,
}) => {
  const [section, setSection] = useState<'stories' | 'resources'>('stories');
  const [category, setCategory] = useState<StoryCategory | 'all' | 'saved'>('all');
  const [sourceFilter, setSourceFilter] = useState<MishnahStory['sourceName'] | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(
    highlightedStoryId || MISHNAH_STORIES[0]?.id || null
  );

  useEffect(() => {
    if (highlightedStoryId) {
      setSection('stories');
      setCategory('all');
      setSourceFilter('all');
      setSearchQuery('');
      setExpandedId(highlightedStoryId);
      requestAnimationFrame(() => {
        const el = document.getElementById(`story-card-${highlightedStoryId}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, [highlightedStoryId]);

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MISHNAH_STORIES.filter((story) => {
      if (category === 'saved' && !savedStoryIds.has(story.id)) return false;
      if (category !== 'all' && category !== 'saved' && story.category !== category) {
        return false;
      }
      if (sourceFilter !== 'all' && story.sourceName !== sourceFilter) return false;
      if (!q) return true;
      return (
        story.title.toLowerCase().includes(q) ||
        story.subtitle.toLowerCase().includes(q) ||
        story.relatedTractate.toLowerCase().includes(q) ||
        story.sourceName.toLowerCase().includes(q) ||
        story.paragraphs.some((p) => p.toLowerCase().includes(q))
      );
    });
  }, [category, sourceFilter, searchQuery, savedStoryIds]);

  const buildSharePayload = (story: MishnahStory): SharePayload => {
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const url = `${baseUrl}?story=${encodeURIComponent(story.id)}`;
    const ref = `${story.relatedTractate} ${story.relatedChapter}:${story.relatedMishnah} · ${story.sourceName}`;
    const plainText = [
      story.title,
      `(${ref})`,
      '',
      story.hebrewQuote,
      `"${story.englishQuote}"`,
      '',
      story.paragraphs[0],
      '',
      `Lesson: ${story.lesson}`,
      '',
      `Read the full story: ${url}`,
    ].join('\n');

    return {
      kind: 'story',
      title: story.title,
      subtitle: story.sourceAttribution,
      hebrewText: story.hebrewQuote,
      englishText: story.lesson,
      reference: ref,
      url,
      plainText,
    };
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-10 pt-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:py-10 md:pb-14 bg-app-canvas">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Editorial Heading + Section Switcher */}
        <header className="pb-7 border-b border-app-hairline space-y-5">
          <div>
            <p className="text-xs tracking-wide text-stone-500 dark:text-stone-400">
              {section === 'stories'
                ? 'Stories & Inspiration · Chabad.org · Aish.com · OU Torah · Torah.org'
                : 'Classic Meforshim · Talmud & Halachah · Authoritative Torah Portals'}
            </p>
            <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-app-ink tracking-tight text-balance">
              {section === 'stories'
                ? 'Stories of Mishnayot'
                : 'Authoritative Torah Resources'}
            </h1>
            <p className="mt-3 text-sm sm:text-[15px] text-stone-600 dark:text-stone-400 max-w-2xl leading-relaxed">
              {section === 'stories'
                ? 'Classic Chassidic and Talmudic accounts celebrating the power of Mishnah study, the lives of the Sages, and elevating souls through learning — each linked directly to its Mishnah in the reader.'
                : 'Complete guide to classic Mishnah commentaries, Talmud and Halachah cross-mappings, and 10 authoritative Torah shiurim and text libraries linked directly to your current study.'}
            </p>
          </div>

          <div
            className="inline-flex items-center p-1 rounded-md bg-app-surface border border-app-hairline"
            role="tablist"
            aria-label="Stories and Torah resources"
          >
            <button
              type="button"
              role="tab"
              aria-selected={section === 'stories'}
              onClick={() => setSection('stories')}
              className={`min-h-[44px] sm:min-h-0 px-3.5 sm:px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                section === 'stories'
                  ? 'bg-app-elevated text-app-ink shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-app-ink'
              }`}
            >
              Stories ({MISHNAH_STORIES.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={section === 'resources'}
              onClick={() => setSection('resources')}
              className={`min-h-[44px] sm:min-h-0 px-3.5 sm:px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                section === 'resources'
                  ? 'bg-app-elevated text-app-ink shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-app-ink'
              }`}
            >
              Torah Resources &amp; Meforshim
            </button>
          </div>
        </header>

        {section === 'resources' ? (
          <TorahResourcesView
            currentSlug={currentSlug}
            currentChapter={currentChapter}
            onOpenMishnahInReader={onOpenMishnahInReader}
          />
        ) : (
        <>
        {/* Interactive Filter Controls + Search */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Category Tabs (Single-row horizontal swipe on mobile, wrapped on desktop) */}
            <div
              role="tablist"
              aria-label="Story themes"
              className="flex items-center gap-1.5 flex-nowrap overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap"
            >
              {STORY_CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(cat.id)}
                    className={`min-h-[44px] sm:min-h-0 px-3.5 sm:px-3 py-1.5 text-xs font-medium rounded-md border transition-colors active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-app-accent bg-app-accent-soft text-app-accent'
                        : 'border-stone-300/80 dark:border-stone-700 text-stone-600 dark:text-stone-400 hover:text-app-ink'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
              <button
                type="button"
                role="tab"
                aria-selected={category === 'saved'}
                onClick={() => setCategory('saved')}
                className={`min-h-[44px] sm:min-h-0 px-3.5 sm:px-3 py-1.5 text-xs font-medium rounded-md border transition-colors active:scale-95 whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  category === 'saved'
                    ? 'border-app-accent bg-app-accent-soft text-app-accent'
                    : 'border-stone-300/80 dark:border-stone-700 text-stone-600 dark:text-stone-400 hover:text-app-ink'
                }`}
              >
                Saved ({savedStoryIds.size})
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Source Filter */}
            <div
              className="inline-flex items-center gap-1 p-0.5 rounded-md bg-app-surface border border-app-hairline overflow-x-auto no-scrollbar max-w-full"
              role="group"
              aria-label="Filter by source"
            >
              {STORY_SOURCES.map((src) => {
                const active = sourceFilter === src;
                return (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setSourceFilter(src)}
                    className={`min-h-[40px] sm:min-h-0 px-3 sm:px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-app-elevated text-app-ink shadow-xs'
                        : 'text-stone-600 dark:text-stone-400 hover:text-app-ink'
                    }`}
                  >
                    {src === 'all' ? 'All Sources' : src}
                  </button>
                );
              })}
            </div>

            {/* Search Stories */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search stories, sages, tractates..."
                className="w-full pl-9 sm:pl-8 pr-9 sm:pr-7 py-2.5 sm:py-1.5 text-base sm:text-xs rounded-md bg-app-elevated border border-stone-300/80 dark:border-stone-700 text-app-ink placeholder:text-stone-400 focus:outline-none focus:border-[var(--app-accent)]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 flex items-center justify-center text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Story Stream */}
        {filteredStories.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-3 rounded-lg border border-app-hairline bg-app-surface">
            <h2 className="font-editorial text-lg font-semibold text-app-ink">
              No matching stories found
            </h2>
            <p className="text-sm text-stone-500 dark:text-stone-400 max-w-md mx-auto">
              Try clearing your search or choosing another source or theme.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                setSourceFilter('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800 cursor-pointer"
            >
              Show All Stories
            </button>
          </div>
        ) : (
          <div className="divide-y divide-stone-200/90 dark:divide-stone-800/90">
            {filteredStories.map((story) => {
              const isExpanded = expandedId === story.id;
              const isSaved = savedStoryIds.has(story.id);

              return (
                <article
                  key={story.id}
                  id={`story-card-${story.id}`}
                  className="scroll-mt-8 py-8 sm:py-10 space-y-5"
                >
                  {/* Quiet Unboxed Metadata */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                      <span className="font-semibold text-app-accent">{story.sourceName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {story.relatedTractate} {story.relatedChapter}:{story.relatedMishnah}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-hebrew text-sm">
                        {story.relatedTractateHe} {numberToHebrew(story.relatedChapter)}:
                        {numberToHebrew(story.relatedMishnah)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{story.readMinutes} min read</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onToggleSaveStory(story.id)}
                        className={`min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-md flex items-center justify-center transition-colors active:scale-95 cursor-pointer ${
                          isSaved
                            ? 'text-app-accent'
                            : 'text-stone-400 hover:text-stone-700 dark:hover:text-stone-200'
                        }`}
                        aria-label={isSaved ? 'Remove saved story' : 'Save story'}
                        title={isSaved ? 'Saved' : 'Save story'}
                      >
                        <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                      </button>

                      <button
                        type="button"
                        onClick={() => onShare(buildSharePayload(story))}
                        className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-md flex items-center justify-center text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition-colors active:scale-95 cursor-pointer"
                        aria-label="Share story"
                        title="Share story"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Story Title & Subtitle */}
                  <div className="space-y-2">
                    <h2 className="font-editorial text-2xl sm:text-[27px] font-semibold text-app-ink tracking-tight leading-snug text-balance">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : story.id)}
                        className="text-left hover:text-[var(--app-accent)] transition-colors cursor-pointer"
                      >
                        {story.title}
                      </button>
                    </h2>
                    <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed max-w-2xl">
                      {story.subtitle}
                    </p>
                  </div>

                  {/* Related Mishnah Anchor Quote */}
                  <div className="p-4 sm:p-5 rounded-lg bg-app-surface border border-app-hairline space-y-2">
                    <p
                      dir="rtl"
                      className="font-hebrew text-xl leading-[1.9] text-app-ink text-right"
                    >
                      {story.hebrewQuote}
                    </p>
                    <p className="font-reader-en text-sm sm:text-[15px] italic text-stone-700 dark:text-stone-300 leading-relaxed">
                      &ldquo;{story.englishQuote}&rdquo;
                    </p>
                  </div>

                  {/* Story Narrative (Preview or Full) */}
                  <div className="font-reader-en text-base sm:text-[17px] leading-[1.85] text-app-secondary space-y-4">
                    {(isExpanded ? story.paragraphs : story.paragraphs.slice(0, 1)).map(
                      (para, idx) => (
                        <p key={idx}>{para}</p>
                      )
                    )}
                  </div>

                  {isExpanded && (
                    <div className="pt-2 space-y-2">
                      <p className="text-xs font-semibold text-app-accent">Takeaway</p>
                      <p className="text-sm sm:text-[15px] text-app-ink leading-relaxed">
                        {story.lesson}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400 pt-1">
                        Attribution: {story.sourceAttribution}
                      </p>
                    </div>
                  )}

                  {/* Clean Action Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : story.id)}
                        className="min-h-[44px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800 transition-colors active:scale-[0.98] cursor-pointer"
                      >
                        {isExpanded ? 'Show Less' : 'Read Full Story'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onOpenMishnahInReader(
                            story.relatedSlug,
                            story.relatedChapter,
                            story.relatedMishnah
                          )
                        }
                        className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-1.5 text-xs font-medium rounded-md bg-app-accent transition-colors active:scale-[0.98] cursor-pointer whitespace-nowrap"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>
                          Open {story.relatedTractate} {story.relatedChapter}:{story.relatedMishnah}
                        </span>
                      </button>
                    </div>

                    <a
                      href={story.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 text-xs font-medium text-app-accent hover:underline"
                    >
                      <span>Explore on {story.sourceName}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        </>
        )}
      </div>
    </div>
  );
};
