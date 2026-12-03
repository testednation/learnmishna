import type { AccentColorId, PageThemeId } from '../types/mishnah';

export interface PageThemeOption {
  id: PageThemeId;
  label: string;
  isDark: boolean;
  canvas: string;
  surface: string;
  surfaceElevated: string;
  ink: string;
  inkSecondary: string;
  border: string;
  swatchBg: string;
  swatchText: string;
}

export interface AccentColorOption {
  id: AccentColorId;
  label: string;
  note: string;
  light: {
    main: string;
    hover: string;
    soft: string;
    border: string;
    onAccent: string;
  };
  dark: {
    main: string;
    hover: string;
    soft: string;
    border: string;
    onAccent: string;
  };
}

export const PAGE_THEME_OPTIONS: PageThemeOption[] = [
  {
    id: 'parchment',
    label: 'Parchment',
    isDark: false,
    canvas: '#FBF9F5',
    surface: '#F4F0E8',
    surfaceElevated: '#FBF9F5',
    ink: '#1C1917',
    inkSecondary: '#44403C',
    border: '#E7E2D8',
    swatchBg: '#FBF9F5',
    swatchText: '#1C1917',
  },
  {
    id: 'sepia',
    label: 'Ivory Sepia',
    isDark: false,
    canvas: '#F5ECD7',
    surface: '#EBDFC5',
    surfaceElevated: '#F8F0DF',
    ink: '#2A2016',
    inkSecondary: '#544332',
    border: '#DFCFAF',
    swatchBg: '#F5ECD7',
    swatchText: '#2A2016',
  },
  {
    id: 'paper',
    label: 'Crisp Paper',
    isDark: false,
    canvas: '#FFFFFF',
    surface: '#F6F6F4',
    surfaceElevated: '#FFFFFF',
    ink: '#141413',
    inkSecondary: '#3F3F3C',
    border: '#E5E5E2',
    swatchBg: '#FFFFFF',
    swatchText: '#141413',
  },
  {
    id: 'night',
    label: 'Night',
    isDark: true,
    canvas: '#141210',
    surface: '#1C1917',
    surfaceElevated: '#26221E',
    ink: '#EFECE6',
    inkSecondary: '#D6D1C8',
    border: '#2B2723',
    swatchBg: '#141210',
    swatchText: '#EFECE6',
  },
];

export const ACCENT_COLOR_OPTIONS: AccentColorOption[] = [
  {
    id: 'tekhelet',
    label: 'Tekhelet',
    note: 'Deep indigo',
    light: {
      main: '#1E3A5F',
      hover: '#162C49',
      soft: 'rgba(30, 58, 95, 0.10)',
      border: 'rgba(30, 58, 95, 0.32)',
      onAccent: '#FBF9F5',
    },
    dark: {
      main: '#7DA5D8',
      hover: '#95B8E3',
      soft: 'rgba(125, 165, 216, 0.16)',
      border: 'rgba(125, 165, 216, 0.38)',
      onAccent: '#141210',
    },
  },
  {
    id: 'cedar',
    label: 'Cedar',
    note: 'Warm mahogany',
    light: {
      main: '#7C2D12',
      hover: '#61220D',
      soft: 'rgba(124, 45, 18, 0.10)',
      border: 'rgba(124, 45, 18, 0.32)',
      onAccent: '#FBF9F5',
    },
    dark: {
      main: '#E29A7A',
      hover: '#ECB095',
      soft: 'rgba(226, 154, 122, 0.16)',
      border: 'rgba(226, 154, 122, 0.38)',
      onAccent: '#141210',
    },
  },
  {
    id: 'olive',
    label: 'Olive',
    note: 'Jerusalem sage',
    light: {
      main: '#24523B',
      hover: '#1B3F2D',
      soft: 'rgba(36, 82, 59, 0.10)',
      border: 'rgba(36, 82, 59, 0.32)',
      onAccent: '#FBF9F5',
    },
    dark: {
      main: '#82C3A1',
      hover: '#9BD2B5',
      soft: 'rgba(130, 195, 161, 0.16)',
      border: 'rgba(130, 195, 161, 0.38)',
      onAccent: '#141210',
    },
  },
  {
    id: 'slate',
    label: 'Slate',
    note: 'Classical ink',
    light: {
      main: '#334155',
      hover: '#1E293B',
      soft: 'rgba(51, 65, 85, 0.10)',
      border: 'rgba(51, 65, 85, 0.32)',
      onAccent: '#FBF9F5',
    },
    dark: {
      main: '#A5B4C7',
      hover: '#BECAD9',
      soft: 'rgba(165, 180, 199, 0.16)',
      border: 'rgba(165, 180, 199, 0.38)',
      onAccent: '#141210',
    },
  },
];

export function getPageTheme(id?: PageThemeId): PageThemeOption {
  return PAGE_THEME_OPTIONS.find((t) => t.id === id) ?? PAGE_THEME_OPTIONS[0];
}

export function getAccentColor(id?: AccentColorId): AccentColorOption {
  return ACCENT_COLOR_OPTIONS.find((a) => a.id === id) ?? ACCENT_COLOR_OPTIONS[0];
}

export function applyReaderAppearance(
  pageThemeId: PageThemeId,
  accentId: AccentColorId
): void {
  const root = document.documentElement;
  const theme = getPageTheme(pageThemeId);
  const accent = getAccentColor(accentId);
  const tone = theme.isDark ? accent.dark : accent.light;

  if (theme.isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  root.dataset.pageTheme = theme.id;
  root.dataset.accent = accent.id;

  root.style.setProperty('--app-canvas', theme.canvas);
  root.style.setProperty('--app-surface', theme.surface);
  root.style.setProperty('--app-surface-elevated', theme.surfaceElevated);
  root.style.setProperty('--app-ink', theme.ink);
  root.style.setProperty('--app-ink-secondary', theme.inkSecondary);
  root.style.setProperty('--app-border', theme.border);
  root.style.setProperty('--app-accent', tone.main);
  root.style.setProperty('--app-accent-hover', tone.hover);
  root.style.setProperty('--app-accent-soft', tone.soft);
  root.style.setProperty('--app-accent-border', tone.border);
  root.style.setProperty('--app-accent-fg', tone.onAccent);
}
