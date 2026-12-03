import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ImageDown,
  Link2,
  Mail,
  MessageCircle,
  Share2,
  X,
} from 'lucide-react';
import type { ReaderPreferences, SharePayload } from '../types/mishnah';
import { getEnglishFontFamily, getHebrewFontFamily } from '../utils/readerFonts';
import { getAccentColor, getPageTheme } from '../utils/readerThemes';

interface ShareModalProps {
  payload: SharePayload | null;
  prefs: ReaderPreferences;
  onClose: () => void;
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length + 3) {
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.,;:!?…]*$/, '')}…`;
  }
  return lines;
}

export const ShareModal: React.FC<ShareModalProps> = ({ payload, prefs, onClose }) => {
  const [copiedMode, setCopiedMode] = useState<'text' | 'link' | null>(null);
  const [downloadingCard, setDownloadingCard] = useState(false);

  useEffect(() => {
    if (!payload) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [payload, onClose]);

  if (!payload) return null;

  const pageTheme = getPageTheme(prefs.pageTheme);
  const accent = getAccentColor(prefs.accentColor);
  const accentTone = pageTheme.isDark ? accent.dark : accent.light;

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(payload.plainText);
      setCopiedMode('text');
      setTimeout(() => setCopiedMode(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(payload.url);
      setCopiedMode('link');
      setTimeout(() => setCopiedMode(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: payload.title,
        text: payload.plainText,
        url: payload.url,
      });
    } catch {
      // User cancelled native share
    }
  };

  const handleDownloadQuoteCard = async () => {
    setDownloadingCard(true);
    try {
      const size = 1080;
      const pad = 92;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Wait briefly for web fonts if available
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      // Background canvas
      ctx.fillStyle = pageTheme.canvas;
      ctx.fillRect(0, 0, size, size);

      // Subtle inner editorial frame
      ctx.strokeStyle = pageTheme.border;
      ctx.lineWidth = 2;
      ctx.strokeRect(44, 44, size - 88, size - 88);

      // Top accent hairline
      ctx.fillStyle = accentTone.main;
      ctx.fillRect(pad, 92, 72, 4);

      // Header metadata
      ctx.fillStyle = accentTone.main;
      ctx.font = `600 24px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'left';
      ctx.direction = 'ltr';
      ctx.fillText(payload.reference, pad, 140);

      // Title
      ctx.fillStyle = pageTheme.ink;
      ctx.font = `600 38px ${getEnglishFontFamily(prefs.englishFont)}`;
      const titleLines = wrapCanvasLines(ctx, payload.title, size - pad * 2, 2);
      let cursorY = 198;
      for (const line of titleLines) {
        ctx.fillText(line, pad, cursorY);
        cursorY += 48;
      }

      // Divider
      cursorY += 12;
      ctx.strokeStyle = pageTheme.border;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pad, cursorY);
      ctx.lineTo(size - pad, cursorY);
      ctx.stroke();
      cursorY += 56;

      // Hebrew quote / text (RTL)
      if (payload.hebrewText) {
        ctx.fillStyle = pageTheme.ink;
        ctx.font = `500 42px ${getHebrewFontFamily(prefs.hebrewFont)}`;
        ctx.textAlign = 'right';
        ctx.direction = 'rtl';
        const heLines = wrapCanvasLines(ctx, payload.hebrewText, size - pad * 2, 5);
        for (const line of heLines) {
          ctx.fillText(line, size - pad, cursorY);
          cursorY += 66;
        }
        cursorY += 24;
      }

      // English text (LTR)
      if (payload.englishText) {
        ctx.fillStyle = pageTheme.inkSecondary;
        ctx.font = `400 30px ${getEnglishFontFamily(prefs.englishFont)}`;
        ctx.textAlign = 'left';
        ctx.direction = 'ltr';
        const remainingSpace = size - 150 - cursorY;
        const maxEnLines = Math.max(2, Math.min(7, Math.floor(remainingSpace / 46)));
        const enLines = wrapCanvasLines(ctx, payload.englishText, size - pad * 2, maxEnLines);
        for (const line of enLines) {
          ctx.fillText(line, pad, cursorY);
          cursorY += 46;
        }
      }

      // Quiet footer mark
      ctx.direction = 'ltr';
      ctx.strokeStyle = pageTheme.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad, size - 122);
      ctx.lineTo(size - pad, size - 122);
      ctx.stroke();

      ctx.fillStyle = accentTone.main;
      ctx.font = `600 22px "Source Serif 4", Georgia, serif`;
      ctx.textAlign = 'left';
      ctx.fillText('Seder Mishnah', pad, size - 82);

      ctx.fillStyle = pageTheme.inkSecondary;
      ctx.font = `400 18px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'right';
      ctx.fillText('Six Orders of the Mishnah', size - pad, size - 82);

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      const safeName = payload.reference.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
      link.download = `Seder-Mishnah-${safeName || 'Quote'}.png`;
      link.click();
    } finally {
      setDownloadingCard(false);
    }
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(payload.plainText)}`;
  const emailHref = `mailto:?subject=${encodeURIComponent(
    `${payload.title} — Seder Mishnah`
  )}&body=${encodeURIComponent(payload.plainText)}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    `${payload.title} (${payload.reference})`
  )}&url=${encodeURIComponent(payload.url)}`;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full sm:max-w-lg max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-xl bg-app-elevated border-t sm:border border-app-hairline shadow-2xl overflow-hidden">
        {/* Mobile Grab Handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-stone-300 dark:bg-stone-700" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3 sm:py-4 border-b border-app-hairline">
          <div className="flex items-center gap-2.5 min-w-0">
            <Share2 className="w-4 h-4 text-app-accent shrink-0" />
            <h2
              id="share-modal-title"
              className="font-editorial text-lg font-semibold text-app-ink truncate"
            >
              Share {payload.kind === 'story' ? 'Story' : payload.kind === 'memorial' ? 'Memorial Study' : 'Mishnah'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 -mr-2 sm:mr-0 flex items-center justify-center p-1.5 rounded-md text-stone-500 hover:text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800 cursor-pointer"
            aria-label="Close share dialog"
          >
            <X className="w-5 h-5 sm:w-4 sm:h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:py-5 space-y-5">
          {/* Live Styled Preview Card */}
          <div className="p-4 sm:p-5 rounded-lg bg-app-canvas border border-app-hairline space-y-2.5 sm:space-y-3">
            <p className="text-xs font-semibold text-app-accent">{payload.reference}</p>
            <p className="font-editorial text-base font-semibold text-app-ink leading-snug">
              {payload.title}
            </p>
            {payload.hebrewText && (
              <p
                dir="rtl"
                className="font-hebrew text-lg leading-[1.85] text-app-ink text-right line-clamp-3"
              >
                {payload.hebrewText}
              </p>
            )}
            {payload.englishText && (
              <p className="font-reader-en text-sm leading-relaxed text-app-secondary line-clamp-3">
                {payload.englishText}
              </p>
            )}
          </div>

          {/* Primary Actions: Copy Text, Copy Link, Download Image Card */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopyText}
              className="min-h-[46px] sm:min-h-[42px] px-4 py-2 text-xs font-medium rounded-lg sm:rounded-md bg-app-accent inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer"
            >
              {copiedMode === 'text' ? (
                <Check className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              ) : (
                <Copy className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              )}
              <span>{copiedMode === 'text' ? 'Copied Text' : 'Copy Formatted Text'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="min-h-[46px] sm:min-h-[42px] px-4 py-2 text-xs font-medium rounded-lg sm:rounded-md border border-app-hairline text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800 inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98] cursor-pointer"
            >
              {copiedMode === 'link' ? (
                <Check className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-app-accent" />
              ) : (
                <Link2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              )}
              <span>{copiedMode === 'link' ? 'Link Copied' : 'Copy Direct Link'}</span>
            </button>

            <button
              type="button"
              disabled={downloadingCard}
              onClick={handleDownloadQuoteCard}
              className="sm:col-span-2 min-h-[46px] sm:min-h-[42px] px-4 py-2 text-xs font-medium rounded-lg sm:rounded-md border border-app-hairline text-app-ink hover:bg-stone-200/50 dark:hover:bg-stone-800 inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98] cursor-pointer disabled:opacity-50"
            >
              <ImageDown className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-app-accent" />
              <span>
                {downloadingCard
                  ? 'Rendering Quote Image...'
                  : 'Download Quote Card (PNG)'}
              </span>
            </button>
          </div>

          {/* Direct Channels */}
          <div className="pt-2 border-t border-app-hairline space-y-2.5">
            <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
              Send directly
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {canNativeShare && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="min-h-[44px] px-3 py-2 text-xs font-medium rounded-lg sm:rounded-md border border-app-hairline bg-app-surface text-app-ink hover:border-[var(--app-accent)] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share…</span>
                </button>
              )}

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3 py-2 text-xs font-medium rounded-lg sm:rounded-md border border-app-hairline bg-app-surface text-app-ink hover:border-[var(--app-accent)] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>

              <a
                href={emailHref}
                className="min-h-[44px] px-3 py-2 text-xs font-medium rounded-lg sm:rounded-md border border-app-hairline bg-app-surface text-app-ink hover:border-[var(--app-accent)] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email</span>
              </a>

              <a
                href={xHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3 py-2 text-xs font-medium rounded-lg sm:rounded-md border border-app-hairline bg-app-surface text-app-ink hover:border-[var(--app-accent)] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span className="font-semibold text-xs leading-none">𝕏</span>
                <span>Post</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
