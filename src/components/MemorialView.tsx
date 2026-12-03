import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  Check,
  Download,
  Printer,
  RefreshCw,
  Save,
  Search,
  Share2,
  BookOpen,
} from 'lucide-react';
import {
  getOfflineMishnayotByLetter,
  type LetterMishnahCandidate,
} from '../services/offlineStore';
import { exportMishnayotToPdf } from '../services/pdfExport';
import type {
  FavoriteItem,
  MemorialMishnahSelection,
  MemorialStudySet,
  ReaderPreferences,
  SharePayload,
} from '../types/mishnah';
import {
  convertEnglishNameToHebrew,
  extractHebrewLettersForAcrostic,
  HEBREW_LETTER_NAMES,
  numberToHebrew,
  searchNameDictionary,
  type NameEntry,
} from '../utils/hebrewUtils';

interface MemorialViewProps {
  prefs: ReaderPreferences;
  favoriteIds: Set<string>;
  activeSet: MemorialStudySet | null;
  externalNameRequest?: { englishName: string; hebrewName: string; nonce: number } | null;
  onActiveSetChange: (set: MemorialStudySet | null) => void;
  onSaveStudySet: (set: MemorialStudySet) => void;
  onToggleFavoriteItem: (item: Omit<FavoriteItem, 'savedAt'>) => void;
  onOpenInReader: (slug: string, chapter: number, targetMishnah?: number) => void;
  onRecordStudiedForGoal?: (mishnahId: string, studied: boolean) => void;
  onShare?: (payload: SharePayload) => void;
}

const NESHAMAH_LETTERS = [
  { display: 'נ', normalized: 'נ' },
  { display: 'ש', normalized: 'ש' },
  { display: 'מ', normalized: 'מ' },
  { display: 'ה', normalized: 'ה' },
];

const MEMORIAL_DRAFT_KEY = 'seder-mishnah-memorial-draft-v1';

interface MemorialDraftState {
  englishName: string;
  hebrewName: string;
  relation: 'ben' | 'bat' | 'none';
  parentEnglishName: string;
  parentHebrewName: string;
  includeNeshamah: boolean;
  includeParentLetters: boolean;
}

function readMemorialDraft(): Partial<MemorialDraftState> {
  try {
    const raw = localStorage.getItem(MEMORIAL_DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Partial<MemorialDraftState>) : {};
  } catch {
    return {};
  }
}

export const MemorialView: React.FC<MemorialViewProps> = ({
  prefs,
  favoriteIds,
  activeSet,
  externalNameRequest,
  onActiveSetChange,
  onSaveStudySet,
  onToggleFavoriteItem,
  onOpenInReader,
  onRecordStudiedForGoal,
  onShare,
}) => {
  const initialDraft = useMemo(() => readMemorialDraft(), []);
  const [nameInput, setNameInput] = useState(
    activeSet?.englishName || initialDraft.englishName || ''
  );
  const [hebrewName, setHebrewName] = useState(
    activeSet?.hebrewName || initialDraft.hebrewName || ''
  );
  const [relation, setRelation] = useState<'ben' | 'bat' | 'none'>(
    activeSet?.relation || initialDraft.relation || 'ben'
  );
  const [parentEnglish, setParentEnglish] = useState(
    activeSet?.parentEnglishName || initialDraft.parentEnglishName || ''
  );
  const [parentHebrew, setParentHebrew] = useState(
    activeSet?.parentHebrewName || initialDraft.parentHebrewName || ''
  );
  const [includeNeshamah, setIncludeNeshamah] = useState(
    activeSet
      ? activeSet.includeNeshamah
      : initialDraft.includeNeshamah ?? true
  );
  const [includeParentLetters, setIncludeParentLetters] = useState(
    activeSet
      ? activeSet.includeParentLetters
      : initialDraft.includeParentLetters ?? false
  );
  const [showNameDropdown, setShowNameDropdown] = useState(false);
  const [showParentDropdown, setShowParentDropdown] = useState(false);
  const [letterPool, setLetterPool] = useState<Record<string, LetterMishnahCandidate[]>>({});
  const [selections, setSelections] = useState<MemorialMishnahSelection[]>(
    activeSet?.selections || []
  );
  const [showCommentary, setShowCommentary] = useState(prefs.showCommentary);
  const [savedNotice, setSavedNotice] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  // Autosave memorial generator form draft on every edit
  useEffect(() => {
    try {
      const draft: MemorialDraftState = {
        englishName: nameInput,
        hebrewName,
        relation,
        parentEnglishName: parentEnglish,
        parentHebrewName: parentHebrew,
        includeNeshamah,
        includeParentLetters,
      };
      localStorage.setItem(MEMORIAL_DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    nameInput,
    hebrewName,
    relation,
    parentEnglish,
    parentHebrew,
    includeNeshamah,
    includeParentLetters,
  ]);

  // Quick standalone converter helper state
  const [converterInput, setConverterInput] = useState('');
  const converterResult = useMemo(
    () => convertEnglishNameToHebrew(converterInput),
    [converterInput]
  );

  // Load all locally available Mishnayot indexed by starting Hebrew letter
  useEffect(() => {
    let mounted = true;
    getOfflineMishnayotByLetter().then((pool) => {
      if (mounted) setLetterPool(pool);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Auto-generate when triggered from browser extension URL query or live flyout preview
  useEffect(() => {
    if (!externalNameRequest) return;
    if (Object.keys(letterPool).length === 0) return;
    const targetHe =
      externalNameRequest.hebrewName ||
      convertEnglishNameToHebrew(externalNameRequest.englishName).hebrew;
    if (!targetHe) return;
    setNameInput(externalNameRequest.englishName);
    setHebrewName(targetHe);
    generateMishnayot(targetHe, '', true, false);
  }, [externalNameRequest?.nonce, letterPool]);

  // Sync if user opened a saved Memorial Set from Favorites tab
  useEffect(() => {
    if (activeSet) {
      setNameInput(activeSet.englishName);
      setHebrewName(activeSet.hebrewName);
      setRelation(activeSet.relation);
      setParentEnglish(activeSet.parentEnglishName);
      setParentHebrew(activeSet.parentHebrewName);
      setIncludeNeshamah(activeSet.includeNeshamah);
      setIncludeParentLetters(activeSet.includeParentLetters);
      setSelections(activeSet.selections);
    }
  }, [activeSet?.id]);

  const nameSuggestions = useMemo(() => searchNameDictionary(nameInput, 6), [nameInput]);
  const parentSuggestions = useMemo(
    () => searchNameDictionary(parentEnglish, 5),
    [parentEnglish]
  );

  const handleNameInputChange = (val: string) => {
    setNameInput(val);
    setShowNameDropdown(true);
    const converted = convertEnglishNameToHebrew(val);
    setHebrewName(converted.hebrew);
  };

  const handleParentInputChange = (val: string) => {
    setParentEnglish(val);
    setShowParentDropdown(true);
    const converted = convertEnglishNameToHebrew(val);
    setParentHebrew(converted.hebrew);
  };

  const pickNameSuggestion = (entry: NameEntry) => {
    setNameInput(entry.english);
    setHebrewName(entry.hebrew);
    if (entry.gender === 'F') setRelation('bat');
    else if (entry.gender === 'M') setRelation('ben');
    setShowNameDropdown(false);
  };

  const pickParentSuggestion = (entry: NameEntry) => {
    setParentEnglish(entry.english);
    setParentHebrew(entry.hebrew);
    setShowParentDropdown(false);
  };

  const generateMishnayot = (
    targetHebrew = hebrewName,
    targetParentHe = parentHebrew,
    withNeshamah = includeNeshamah,
    withParent = includeParentLetters
  ) => {
    const baseLetters = extractHebrewLettersForAcrostic(targetHebrew);
    if (baseLetters.length === 0) return;

    const parentLetters =
      withParent && targetParentHe
        ? extractHebrewLettersForAcrostic(targetParentHe)
        : [];

    const fullSequence: Array<{
      display: string;
      normalized: string;
      isNeshamahSlot: boolean;
    }> = [
      ...baseLetters.map((l) => ({ ...l, isNeshamahSlot: false })),
      ...parentLetters.map((l) => ({ ...l, isNeshamahSlot: false })),
      ...(withNeshamah
        ? NESHAMAH_LETTERS.map((l) => ({ ...l, isNeshamahSlot: true }))
        : []),
    ];

    // Track used citations per letter so repeated letters (e.g. "ה" or "א") get distinct Mishnayot
    const usedCountByLetter: Record<string, number> = {};

    const generated: MemorialMishnahSelection[] = [];
    for (let idx = 0; idx < fullSequence.length; idx++) {
      const item = fullSequence[idx];
      const candidates = letterPool[item.normalized] || [];
      if (candidates.length === 0) continue;
      const offset = usedCountByLetter[item.normalized] || 0;
      usedCountByLetter[item.normalized] = offset + 1;
      const picked = candidates[offset % candidates.length];

      generated.push({
        slotId: `${idx}-${item.normalized}-${picked.sefariaSlug}-${picked.chapter}-${picked.mishnahNumber}`,
        letter: item.normalized,
        displayLetter: item.display,
        isNeshamahSlot: item.isNeshamahSlot,
        sefariaSlug: picked.sefariaSlug,
        tractateName: picked.tractateName,
        tractateHeName: picked.tractateHeName,
        chapter: picked.chapter,
        mishnahNumber: picked.mishnahNumber,
        he: picked.he,
        en: picked.en,
        explanation: picked.explanation,
        studied: false,
      });
    }

    setSelections(generated);
    const now = Date.now();
    const isSameName =
      activeSet && activeSet.hebrewName.trim() === targetHebrew.trim();
    const studySet: MemorialStudySet = {
      id: isSameName ? activeSet.id : `memorial-${now}`,
      englishName: nameInput.trim() || convertEnglishNameToHebrew(targetHebrew).english,
      hebrewName: targetHebrew.trim(),
      relation,
      parentEnglishName: parentEnglish.trim(),
      parentHebrewName: targetParentHe.trim(),
      includeNeshamah: withNeshamah,
      includeParentLetters: withParent,
      selections: generated,
      createdAt: isSameName ? activeSet.createdAt : now,
      updatedAt: now,
    };
    onActiveSetChange(studySet);
    onSaveStudySet(studySet);
  };

  const handleSwapMishnah = (slotIndex: number) => {
    const current = selections[slotIndex];
    if (!current) return;
    const candidates = letterPool[current.letter] || [];
    if (candidates.length <= 1) return;

    const currentIdx = candidates.findIndex(
      (c) =>
        c.sefariaSlug === current.sefariaSlug &&
        c.chapter === current.chapter &&
        c.mishnahNumber === current.mishnahNumber
    );
    const next = candidates[(currentIdx + 1) % candidates.length];

    const updated = selections.map((sel, i) =>
      i === slotIndex
        ? {
            ...sel,
            sefariaSlug: next.sefariaSlug,
            tractateName: next.tractateName,
            tractateHeName: next.tractateHeName,
            chapter: next.chapter,
            mishnahNumber: next.mishnahNumber,
            he: next.he,
            en: next.en,
            explanation: next.explanation,
          }
        : sel
    );
    setSelections(updated);
    if (activeSet) {
      const nextSet = { ...activeSet, selections: updated, updatedAt: Date.now() };
      onActiveSetChange(nextSet);
      onSaveStudySet(nextSet);
    }
  };

  const handleToggleSlotStudied = (slotIndex: number) => {
    const target = selections[slotIndex];
    if (!target) return;
    const nextStudied = !target.studied;
    const updated = selections.map((sel, i) =>
      i === slotIndex ? { ...sel, studied: nextStudied } : sel
    );
    setSelections(updated);
    onRecordStudiedForGoal?.(
      `${target.sefariaSlug}.${target.chapter}.${target.mishnahNumber}`,
      nextStudied
    );
    if (activeSet) {
      const nextSet = { ...activeSet, selections: updated, updatedAt: Date.now() };
      onActiveSetChange(nextSet);
      onSaveStudySet(nextSet);
    }
  };

  const dedicationHebrew = useMemo(() => {
    if (!hebrewName.trim()) return '';
    const relHe = relation === 'ben' ? 'בן' : relation === 'bat' ? 'בת' : '';
    const parentPart = relHe && parentHebrew.trim() ? ` ${relHe} ${parentHebrew.trim()}` : '';
    return `לעילוי נשמת ${hebrewName.trim()}${parentPart} ז״ל`;
  }, [hebrewName, relation, parentHebrew]);

  const dedicationEnglish = useMemo(() => {
    const displayEn =
      nameInput.trim() || convertEnglishNameToHebrew(hebrewName).english;
    if (!displayEn) return '';
    const relEn = relation === 'ben' ? 'ben' : relation === 'bat' ? 'bat' : '';
    const parentPart =
      relEn && parentEnglish.trim() ? ` ${relEn} ${parentEnglish.trim()}` : '';
    return `In loving memory of ${displayEn}${parentPart}`;
  }, [nameInput, hebrewName, relation, parentEnglish]);

  const handleSave = () => {
    if (!hebrewName.trim() || selections.length === 0) return;
    const now = Date.now();
    const studySet: MemorialStudySet = {
      id: activeSet?.id || `memorial-${now}`,
      englishName: nameInput.trim() || convertEnglishNameToHebrew(hebrewName).english,
      hebrewName: hebrewName.trim(),
      relation,
      parentEnglishName: parentEnglish.trim(),
      parentHebrewName: parentHebrew.trim(),
      includeNeshamah,
      includeParentLetters,
      selections,
      createdAt: activeSet?.createdAt || now,
      updatedAt: now,
    };
    onActiveSetChange(studySet);
    onSaveStudySet(studySet);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleExportPdf = async () => {
    if (selections.length === 0) return;
    setExportingPdf(true);
    try {
      await exportMishnayotToPdf({
        filename: `Mishnayot-Memorial-${nameInput || 'Study'}`,
        titleEn: dedicationEnglish || 'Memorial Mishnayot',
        dedicationHe: dedicationHebrew,
        dedicationEn: dedicationEnglish,
        entries: selections.map((s) => ({
          letterLabel: `${s.displayLetter} (${HEBREW_LETTER_NAMES[s.displayLetter] || s.letter})${
            s.isNeshamahSlot ? ' · Neshamah' : ''
          }`,
          headingEn: `${s.tractateName} ${s.chapter}:${s.mishnahNumber}`,
          headingHe: `${s.tractateHeName} ${numberToHebrew(s.chapter)}:${numberToHebrew(
            s.mishnahNumber
          )}`,
          he: s.he,
          en: s.en,
          explanation: s.explanation,
        })),
        includeHebrew: true,
        includeEnglish: true,
        includeCommentary: showCommentary,
      });
    } finally {
      setExportingPdf(false);
    }
  };

  const handleShareMemorial = () => {
    if (!onShare || selections.length === 0) return;
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const url = `${baseUrl}?memorialName=${encodeURIComponent(
      nameInput.trim() || hebrewName.trim()
    )}&hebrewName=${encodeURIComponent(hebrewName.trim())}`;
    const letterSummary = selections
      .map(
        (s) =>
          `${s.displayLetter} — ${s.tractateName} ${s.chapter}:${s.mishnahNumber}${
            s.isNeshamahSlot ? ' (Neshamah)' : ''
          }`
      )
      .join('\n');
    const plainText = [
      dedicationHebrew,
      dedicationEnglish,
      '',
      `${selections.length} Memorial Mishnayot:`,
      letterSummary,
      '',
      `Open & study together: ${url}`,
    ]
      .filter(Boolean)
      .join('\n');

    onShare({
      kind: 'memorial',
      title: dedicationEnglish || 'Memorial Mishnayot',
      subtitle: `${selections.length} Mishnayot · L'ilui Nishmat`,
      reference: `Memorial · ${nameInput.trim() || hebrewName.trim() || 'Mishnayot'}`,
      hebrewText: dedicationHebrew,
      englishText: `${selections.length} letter-by-letter Mishnayot prepared for study (${selections
        .map((s) => `${s.tractateName} ${s.chapter}:${s.mishnahNumber}`)
        .slice(0, 4)
        .join(', ')}${selections.length > 4 ? '…' : ''}).`,
      plainText,
      url,
    });
  };

  const studiedCount = selections.filter((s) => s.studied).length;

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-10 pt-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:py-10 md:pb-12 bg-app-canvas text-app-ink">
      <div className="max-w-4xl mx-auto space-y-12">
        {/* Page Heading */}
        <header className="no-print pb-8 border-b border-app-hairline">
          <p className="text-xs tracking-wide text-stone-500 dark:text-stone-400">
            L&rsquo;ilui Nishmat · לעילוי נשמת
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-app-ink text-balance">
            Memorial Mishnayot Generator
          </h1>
          <p className="mt-3 text-sm sm:text-[15px] text-app-secondary max-w-2xl leading-relaxed">
            Enter a loved one&rsquo;s English or Hebrew name to generate traditional Mishnayot
            beginning with each letter of their name, along with the closing letters of{' '}
            <span className="font-hebrew text-base">נשמה</span> (Neshamah). Works completely
            offline.
          </p>
        </header>

        {/* Generator Form + Name Converter Grid */}
        <section className="no-print grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 7 cols: Deceased Name Form */}
          <div className="lg:col-span-7 p-6 sm:p-7 rounded-lg bg-app-surface border border-app-hairline space-y-5">
            <h2 className="font-editorial text-xl font-semibold text-app-ink">
              Generate Study Sheet
            </h2>

            {/* Name of Deceased */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative">
                <label
                  htmlFor="deceased-english"
                  className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5"
                >
                  Deceased&rsquo;s Name (English or Hebrew)
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="deceased-english"
                    type="text"
                    value={nameInput}
                    onChange={(e) => handleNameInputChange(e.target.value)}
                    onFocus={() => setShowNameDropdown(true)}
                    onBlur={() => setTimeout(() => setShowNameDropdown(false), 180)}
                    placeholder="e.g. Abraham, Sarah, משה..."
                    className="w-full min-h-[44px] sm:min-h-0 pl-8 pr-3 py-2 text-base sm:text-sm rounded-md bg-app-canvas border border-app-hairline text-app-ink placeholder:text-stone-400 focus:outline-none focus:border-app-accent"
                  />
                </div>
                {showNameDropdown && nameSuggestions.length > 0 && (
                  <ul className="absolute z-30 left-0 right-0 mt-1 rounded-md bg-app-elevated border border-app-hairline shadow-lg max-h-60 overflow-y-auto divide-y divide-stone-200/70 dark:divide-stone-800">
                    {nameSuggestions.map((entry) => (
                      <li key={`${entry.english}-${entry.hebrew}`}>
                        <button
                          type="button"
                          onMouseDown={() => pickNameSuggestion(entry)}
                          className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 flex items-center justify-between text-left hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                        >
                          <div>
                            <span className="text-sm font-medium text-app-ink">
                              {entry.english}
                            </span>
                            {entry.meaning && (
                              <span className="block text-[11px] text-stone-500 dark:text-stone-400">
                                {entry.meaning}
                              </span>
                            )}
                          </div>
                          <span className="font-hebrew text-base text-app-accent">
                            {entry.hebrew}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <label
                  htmlFor="deceased-hebrew"
                  className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5"
                >
                  Hebrew Letters (Editable)
                </label>
                <input
                  id="deceased-hebrew"
                  type="text"
                  dir="rtl"
                  value={hebrewName}
                  onChange={(e) => setHebrewName(e.target.value)}
                  placeholder="שם בעברית"
                  className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 font-hebrew text-lg rounded-md bg-app-canvas border border-app-hairline text-app-ink placeholder:text-stone-400 focus:outline-none focus:border-app-accent"
                />
              </div>
            </div>

            {/* Parent's Name (Optional ben/bat) */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">
                  Relation
                </label>
                <select
                  value={relation}
                  onChange={(e) => setRelation(e.target.value as 'ben' | 'bat' | 'none')}
                  className="w-full min-h-[44px] sm:min-h-0 px-2.5 py-2 text-base sm:text-sm rounded-md bg-app-canvas border border-app-hairline text-app-ink focus:outline-none focus:border-app-accent"
                >
                  <option value="ben">ben (בן)</option>
                  <option value="bat">bat (בת)</option>
                  <option value="none">None</option>
                </select>
              </div>

              {relation !== 'none' && (
                <>
                  <div className="sm:col-span-5 relative">
                    <label
                      htmlFor="parent-english"
                      className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5"
                    >
                      Parent&rsquo;s Name (Optional)
                    </label>
                    <input
                      id="parent-english"
                      type="text"
                      value={parentEnglish}
                      onChange={(e) => handleParentInputChange(e.target.value)}
                      onFocus={() => setShowParentDropdown(true)}
                      onBlur={() => setTimeout(() => setShowParentDropdown(false), 180)}
                      placeholder="e.g. Isaac, Miriam..."
                      className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-base sm:text-sm rounded-md bg-app-canvas border border-app-hairline text-app-ink placeholder:text-stone-400 focus:outline-none focus:border-app-accent"
                    />
                    {showParentDropdown && parentSuggestions.length > 0 && (
                      <ul className="absolute z-30 left-0 right-0 mt-1 rounded-md bg-app-elevated border border-app-hairline shadow-lg max-h-52 overflow-y-auto divide-y divide-stone-200/70 dark:divide-stone-800">
                        {parentSuggestions.map((entry) => (
                          <li key={`p-${entry.english}-${entry.hebrew}`}>
                            <button
                              type="button"
                              onMouseDown={() => pickParentSuggestion(entry)}
                              className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 flex items-center justify-between text-left hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                            >
                              <span className="text-sm text-app-ink">
                                {entry.english}
                              </span>
                              <span className="font-hebrew text-base text-app-accent">
                                {entry.hebrew}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="sm:col-span-4">
                    <label
                      htmlFor="parent-hebrew"
                      className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5"
                    >
                      Parent (Hebrew)
                    </label>
                    <input
                      id="parent-hebrew"
                      type="text"
                      dir="rtl"
                      value={parentHebrew}
                      onChange={(e) => setParentHebrew(e.target.value)}
                      placeholder="שם האב / האם"
                      className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 font-hebrew text-lg rounded-md bg-app-canvas border border-app-hairline text-app-ink placeholder:text-stone-400 focus:outline-none focus:border-app-accent"
                    />
                  </div>
                </>
              )}
            </div>

            {/* Traditional Options */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1 pt-1">
              <label className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-2.5 text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeNeshamah}
                  onChange={(e) => setIncludeNeshamah(e.target.checked)}
                  className="w-4 h-4 rounded border-stone-300 text-[#1E3A5F] focus:ring-[#1E3A5F]"
                />
                <span>Include closing נ-ש-מ-ה (Neshamah) Mishnayot</span>
              </label>

              {relation !== 'none' && parentHebrew.trim() && (
                <label className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-2.5 text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeParentLetters}
                    onChange={(e) => setIncludeParentLetters(e.target.checked)}
                    className="w-4 h-4 rounded border-stone-300 text-[#1E3A5F] focus:ring-[#1E3A5F]"
                  />
                  <span>Also include letters of parent&rsquo;s name</span>
                </label>
              )}
            </div>

            {/* Generate Action */}
            <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
              <button
                type="button"
                disabled={!hebrewName.trim()}
                onClick={() => generateMishnayot()}
                className="w-full sm:w-auto min-h-[46px] sm:min-h-0 px-5 py-2.5 text-sm font-medium rounded-md bg-app-accent disabled:opacity-40 transition-colors active:scale-[0.98] cursor-pointer disabled:cursor-default whitespace-nowrap"
              >
                Generate Mishnayot
              </button>

              {/* Quick sample links */}
              <div className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
                <span>Try:</span>
                {[
                  { en: 'David', he: 'דוד', rel: 'ben' as const },
                  { en: 'Sarah', he: 'שרה', rel: 'bat' as const },
                  { en: 'Moshe', he: 'משה', rel: 'ben' as const },
                ].map((sample, i) => (
                  <React.Fragment key={sample.en}>
                    {i > 0 && <span aria-hidden="true">·</span>}
                    <button
                      type="button"
                      onClick={() => {
                        setNameInput(sample.en);
                        setHebrewName(sample.he);
                        setRelation(sample.rel);
                        generateMishnayot(sample.he, parentHebrew, includeNeshamah, false);
                      }}
                      className="min-h-[36px] sm:min-h-0 px-1.5 hover:text-app-accent underline underline-offset-2 cursor-pointer"
                    >
                      {sample.en}
                    </button>
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          {/* Right 5 cols: Dedicated English ↔ Hebrew Name Converter */}
          <div className="lg:col-span-5 p-6 sm:p-7 rounded-lg border border-app-hairline bg-app-elevated space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-lg font-semibold text-app-ink">
                English ↔ Hebrew Converter
              </h2>
              <ArrowLeftRight className="w-4 h-4 text-stone-400" />
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
              Type any English or Hebrew name to find traditional Hebrew equivalents, meanings,
              and phonetic transliteration.
            </p>

            <input
              type="text"
              value={converterInput}
              onChange={(e) => setConverterInput(e.target.value)}
              placeholder="Type English or עברית (e.g. Rebecca, חיים)..."
              className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-base sm:text-sm rounded-md bg-app-surface border border-app-hairline text-app-ink placeholder:text-stone-400 focus:outline-none focus:border-app-accent"
            />

            {converterInput.trim() ? (
              <div className="pt-2 space-y-3">
                <div className="p-4 rounded-md bg-[#F4F0E8]/80 dark:bg-[#1F1C19] border border-stone-200/80 dark:border-stone-800">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-xs text-stone-500 dark:text-stone-400">
                      {converterResult.isExactMatch ? 'Traditional match' : 'Phonetic conversion'}
                    </span>
                    <span className="text-sm font-medium text-[#1C1917] dark:text-[#EFECE6]">
                      {converterResult.english}
                    </span>
                  </div>
                  <p
                    dir="rtl"
                    className="mt-2 font-hebrew text-3xl text-right text-[#1E3A5F] dark:text-[#7DA5D8]"
                  >
                    {converterResult.hebrew}
                  </p>
                  {converterResult.matchedEntries.length > 0 && (
                    <p className="mt-2 text-xs text-stone-600 dark:text-stone-400">
                      {converterResult.matchedEntries
                        .map((e) => (e.meaning ? `${e.english}: ${e.meaning}` : e.english))
                        .join(' · ')}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setNameInput(converterResult.english);
                    setHebrewName(converterResult.hebrew);
                    generateMishnayot(
                      converterResult.hebrew,
                      parentHebrew,
                      includeNeshamah,
                      includeParentLetters
                    );
                  }}
                  className="w-full min-h-[44px] sm:min-h-0 py-2 text-xs font-medium rounded-md border border-app-accent text-app-accent hover:bg-app-accent-soft transition-colors active:scale-[0.98] cursor-pointer"
                >
                  Use &ldquo;{converterResult.hebrew}&rdquo; for Memorial Study
                </button>
              </div>
            ) : (
              <div className="pt-1 text-xs text-stone-500 dark:text-stone-400 space-y-1.5">
                <p className="font-medium text-stone-600 dark:text-stone-300">
                  Common Conversions
                </p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                  {[
                    ['Abraham', 'אברהם'],
                    ['Miriam', 'מרים'],
                    ['Rachel', 'רחל'],
                    ['Chaim', 'חיים'],
                    ['Esther', 'אסתר'],
                    ['Joseph', 'יוסף'],
                  ].map(([en, he]) => (
                    <button
                      key={en}
                      type="button"
                      onClick={() => setConverterInput(en)}
                      className="min-h-[40px] sm:min-h-0 flex items-center justify-between py-1 hover:text-app-accent transition-colors cursor-pointer"
                    >
                      <span>{en}</span>
                      <span className="font-hebrew text-sm">{he}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Generated Memorial Study Sheet */}
        {selections.length > 0 && (
          <section className="space-y-8">
            {/* Dedication Banner & Actions */}
            <div className="p-6 sm:p-8 rounded-lg border border-stone-200 dark:border-stone-800 bg-[#F4F0E8]/60 dark:bg-[#1C1917]">
              <div className="text-center space-y-2">
                <p className="text-xs tracking-wide text-stone-500 dark:text-stone-400 tabular-nums">
                  Memorial Study Sheet · {selections.length} Mishnayot · {studiedCount} Studied · Auto-saved
                </p>
                <h2
                  dir="rtl"
                  className="font-hebrew text-3xl sm:text-4xl font-bold text-[#1C1917] dark:text-[#EFECE6]"
                >
                  {dedicationHebrew}
                </h2>
                <p className="font-editorial italic text-base sm:text-lg text-stone-600 dark:text-stone-400">
                  {dedicationEnglish}
                </p>
              </div>

              {/* Acrostic Letter Jump Strip */}
              <div
                dir="rtl"
                className="no-print mt-6 flex flex-wrap items-center justify-center gap-2"
              >
                {selections.map((sel, idx) => (
                  <a
                    key={sel.slotId}
                    href={`#memorial-slot-${idx}`}
                    className={`w-11 h-11 sm:w-9 sm:h-9 rounded-md border flex items-center justify-center font-hebrew text-lg transition-colors active:scale-95 ${
                      sel.studied
                        ? 'bg-app-accent border-app-accent'
                        : sel.isNeshamahSlot
                        ? 'bg-app-canvas border-app-hairline text-stone-600 dark:text-stone-400 hover:border-app-accent'
                        : 'bg-app-canvas border-app-hairline text-app-ink hover:border-app-accent'
                    }`}
                    title={`${sel.displayLetter} (${HEBREW_LETTER_NAMES[sel.displayLetter] || sel.letter}) — ${sel.tractateName} ${sel.chapter}:${sel.mishnahNumber}`}
                  >
                    {sel.displayLetter}
                  </a>
                ))}
              </div>

              {/* Action Bar */}
              <div className="no-print mt-6 pt-5 border-t border-app-hairline flex flex-wrap items-center justify-between gap-3">
                <label className="min-h-[40px] sm:min-h-0 inline-flex items-center gap-2.5 text-xs text-stone-600 dark:text-stone-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showCommentary}
                    onChange={(e) => setShowCommentary(e.target.checked)}
                    className="w-4 h-4 rounded border-stone-300 text-[#1E3A5F]"
                  />
                  <span>Show Commentary (also included in PDF)</span>
                </label>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleSave}
                    className="min-h-[44px] sm:min-h-0 flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-app-hairline text-app-ink hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors active:scale-[0.98] cursor-pointer whitespace-nowrap"
                  >
                    {savedNotice ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                    <span>{savedNotice ? 'Saved' : 'Save Study List'}</span>
                  </button>

                  {onShare && (
                    <button
                      type="button"
                      onClick={handleShareMemorial}
                      className="min-h-[44px] sm:min-h-0 flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-app-hairline text-app-ink hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors active:scale-[0.98] cursor-pointer whitespace-nowrap"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Share</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-app-hairline text-app-ink hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors active:scale-[0.98] cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print</span>
                  </button>

                  <button
                    type="button"
                    disabled={exportingPdf}
                    onClick={handleExportPdf}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-app-accent disabled:opacity-50 transition-colors active:scale-[0.98] cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{exportingPdf ? 'Creating PDF...' : 'Download Memorial PDF'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Letter-by-Letter Mishnayot List */}
            <div className="divide-y divide-stone-200 dark:divide-stone-800">
              {selections.map((sel, idx) => {
                const favId = `${sel.sefariaSlug}.${sel.chapter}.${sel.mishnahNumber}`;
                const isFav = favoriteIds.has(favId);
                const alternativesCount = (letterPool[sel.letter] || []).length;

                return (
                  <article
                    key={sel.slotId}
                    id={`memorial-slot-${idx}`}
                    className="scroll-mt-8 py-9 sm:py-11 print-break-avoid"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                      <div className="flex items-center gap-3">
                        <span className="font-hebrew text-2xl font-bold text-[#1E3A5F] dark:text-[#7DA5D8]">
                          {sel.displayLetter}
                        </span>
                        <div className="text-xs text-stone-500 dark:text-stone-400">
                          <span className="font-semibold text-[#1C1917] dark:text-[#EFECE6]">
                            {sel.tractateName} {sel.chapter}:{sel.mishnahNumber}
                          </span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="font-hebrew text-sm">
                            {sel.tractateHeName} {numberToHebrew(sel.chapter)}:
                            {numberToHebrew(sel.mishnahNumber)}
                          </span>
                          {sel.isNeshamahSlot && (
                            <>
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span>Neshamah</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="no-print flex items-center gap-1 sm:gap-1.5">
                        {alternativesCount > 1 && (
                          <button
                            type="button"
                            onClick={() => handleSwapMishnah(idx)}
                            className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 px-3 sm:px-2.5 py-1.5 sm:py-1 text-xs rounded-md border border-app-hairline text-app-secondary hover:bg-stone-200/50 dark:hover:bg-stone-800 transition-colors active:scale-95 cursor-pointer"
                            title={`Cycle through ${alternativesCount} Mishnayot starting with ${sel.letter}`}
                          >
                            <RefreshCw className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                            <span>Swap</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onOpenInReader(sel.sefariaSlug, sel.chapter, sel.mishnahNumber)}
                          className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-md flex items-center justify-center text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 active:scale-95 cursor-pointer"
                          title="Open full chapter in Reader"
                          aria-label="Open full chapter in Reader"
                        >
                          <BookOpen className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onToggleFavoriteItem({
                              id: favId,
                              sefariaSlug: sel.sefariaSlug,
                              tractateName: sel.tractateName,
                              tractateHeName: sel.tractateHeName,
                              chapter: sel.chapter,
                              mishnahNumber: sel.mishnahNumber,
                              he: sel.he,
                              en: sel.en,
                              explanation: sel.explanation,
                            })
                          }
                          className={`min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-1.5 rounded-md flex items-center justify-center active:scale-95 cursor-pointer ${
                            isFav
                              ? 'text-app-accent'
                              : 'text-stone-400 hover:text-stone-700 dark:hover:text-stone-200'
                          }`}
                          aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
                        >
                          <Bookmark className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleSlotStudied(idx)}
                          className={`min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 px-3 sm:px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded-md transition-colors active:scale-95 cursor-pointer ${
                            sel.studied
                              ? 'bg-app-accent'
                              : 'border border-app-hairline text-app-secondary hover:bg-stone-200/50 dark:hover:bg-stone-800'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{sel.studied ? 'Studied' : 'Mark Studied'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Hebrew Text */}
                    <p
                      dir="rtl"
                      className="font-hebrew text-2xl leading-[2.05] text-[#1C1917] dark:text-[#F4F1EC] text-right"
                    >
                      {sel.he}
                    </p>

                    {/* English Translation with Quiet Hairline Breathing Room */}
                    <div className="mt-5 pt-5 border-t border-stone-200/60 dark:border-stone-800/60">
                      <p className="font-reader-en text-[17px] leading-[1.85] text-[#292524] dark:text-[#E5E0D8]">
                        {sel.en}
                      </p>
                    </div>

                    {/* Optional Commentary */}
                    {showCommentary && sel.explanation && (
                      <div className="mt-5 p-5 rounded-md bg-[#F4F0E8]/80 dark:bg-[#1C1917] border border-stone-200/80 dark:border-stone-800">
                        <p className="text-xs font-semibold text-[#1E3A5F] dark:text-[#7DA5D8] mb-2">
                          Explanation &amp; Commentary
                        </p>
                        <p className="font-reader-en text-[15px] leading-[1.75] text-stone-700 dark:text-stone-300 whitespace-pre-line">
                          {sel.explanation}
                        </p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
