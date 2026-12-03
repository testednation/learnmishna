import type { EnglishFontId, HebrewFontId, LineSpacingId } from '../types/mishnah';

export interface ReaderFontOption<T extends string> {
  id: T;
  label: string;
  styleNote: string;
  fontFamily: string;
  sample: string;
}

export const HEBREW_FONT_OPTIONS: ReaderFontOption<HebrewFontId>[] = [
  {
    id: 'frank-ruhl',
    label: 'Frank Ruhl',
    styleNote: 'Classic Jerusalem book serif',
    fontFamily: '"Frank Ruhl Libre", "David", "Times New Roman", serif',
    sample: 'מֵאֵימָתַי קוֹרִין אֶת שְׁמַע',
  },
  {
    id: 'david-libre',
    label: 'David Libre',
    styleNote: 'Traditional print serif',
    fontFamily: '"David Libre", "David", Georgia, serif',
    sample: 'מֵאֵימָתַי קוֹרִין אֶת שְׁמַע',
  },
  {
    id: 'noto-serif-he',
    label: 'Noto Serif Hebrew',
    styleNote: 'Balanced scholarly serif',
    fontFamily: '"Noto Serif Hebrew", "Frank Ruhl Libre", serif',
    sample: 'מֵאֵימָתַי קוֹרִין אֶת שְׁמַע',
  },
  {
    id: 'bona-nova',
    label: 'Bona Nova',
    styleNote: 'Refined editorial Hebrew serif',
    fontFamily: '"Bona Nova", "Frank Ruhl Libre", serif',
    sample: 'מֵאֵימָתַי קוֹרִין אֶת שְׁמַע',
  },
  {
    id: 'noto-rashi',
    label: 'Rashi Script',
    styleNote: 'Traditional commentary lettering',
    fontFamily: '"Noto Rashi Hebrew", "Frank Ruhl Libre", serif',
    sample: 'מֵאֵימָתַי קוֹרִין אֶת שְׁמַע',
  },
  {
    id: 'heebo',
    label: 'Heebo',
    styleNote: 'Crisp screen sans-serif',
    fontFamily: '"Heebo", -apple-system, sans-serif',
    sample: 'מֵאֵימָתַי קוֹרִין אֶת שְׁמַע',
  },
  {
    id: 'assistant',
    label: 'Assistant',
    styleNote: 'Soft open sans for long study',
    fontFamily: '"Assistant", -apple-system, sans-serif',
    sample: 'מֵאֵימָתַי קוֹרִין אֶת שְׁמַע',
  },
  {
    id: 'rubik',
    label: 'Rubik',
    styleNote: 'Friendly rounded modern sans',
    fontFamily: '"Rubik", -apple-system, sans-serif',
    sample: 'מֵאֵימָתַי קוֹרִין אֶת שְׁמַע',
  },
];

export const ENGLISH_FONT_OPTIONS: ReaderFontOption<EnglishFontId>[] = [
  {
    id: 'source-serif',
    label: 'Source Serif',
    styleNote: 'Editorial book serif',
    fontFamily: '"Source Serif 4", Georgia, serif',
    sample: 'From what time may one recite the Shema?',
  },
  {
    id: 'eb-garamond',
    label: 'EB Garamond',
    styleNote: 'Classical print book serif',
    fontFamily: '"EB Garamond", Georgia, serif',
    sample: 'From what time may one recite the Shema?',
  },
  {
    id: 'crimson-pro',
    label: 'Crimson Pro',
    styleNote: 'Warm literary study serif',
    fontFamily: '"Crimson Pro", Georgia, serif',
    sample: 'From what time may one recite the Shema?',
  },
  {
    id: 'literata',
    label: 'Literata',
    styleNote: 'E-reader long-form serif',
    fontFamily: '"Literata", Georgia, serif',
    sample: 'From what time may one recite the Shema?',
  },
  {
    id: 'lora',
    label: 'Lora',
    styleNote: 'Balanced contemporary serif',
    fontFamily: '"Lora", Georgia, serif',
    sample: 'From what time may one recite the Shema?',
  },
  {
    id: 'merriweather',
    label: 'Merriweather',
    styleNote: 'High-clarity screen serif',
    fontFamily: '"Merriweather", Georgia, serif',
    sample: 'From what time may one recite the Shema?',
  },
  {
    id: 'atkinson',
    label: 'Atkinson Hyperlegible',
    styleNote: 'High-legibility low-strain sans',
    fontFamily: '"Atkinson Hyperlegible", -apple-system, sans-serif',
    sample: 'From what time may one recite the Shema?',
  },
  {
    id: 'jakarta-sans',
    label: 'Plus Jakarta Sans',
    styleNote: 'Clean geometric sans',
    fontFamily: '"Plus Jakarta Sans", -apple-system, sans-serif',
    sample: 'From what time may one recite the Shema?',
  },
];

export const LINE_SPACING_OPTIONS: Array<{
  id: LineSpacingId;
  label: string;
  heLeading: string;
  enLeading: string;
}> = [
  {
    id: 'compact',
    label: 'Compact',
    heLeading: 'leading-[1.7]',
    enLeading: 'leading-[1.58]',
  },
  {
    id: 'comfortable',
    label: 'Comfortable',
    heLeading: 'leading-[1.95]',
    enLeading: 'leading-[1.8]',
  },
  {
    id: 'generous',
    label: 'Generous',
    heLeading: 'leading-[2.25]',
    enLeading: 'leading-[2.05]',
  },
];

export function getHebrewFontFamily(id?: HebrewFontId): string {
  return (
    HEBREW_FONT_OPTIONS.find((f) => f.id === id)?.fontFamily ??
    HEBREW_FONT_OPTIONS[0].fontFamily
  );
}

export function getEnglishFontFamily(id?: EnglishFontId): string {
  return (
    ENGLISH_FONT_OPTIONS.find((f) => f.id === id)?.fontFamily ??
    ENGLISH_FONT_OPTIONS[0].fontFamily
  );
}

export function getLineSpacingClasses(id?: LineSpacingId): {
  heLeading: string;
  enLeading: string;
} {
  return (
    LINE_SPACING_OPTIONS.find((o) => o.id === id) ?? LINE_SPACING_OPTIONS[1]
  );
}
