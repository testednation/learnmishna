import { jsPDF } from 'jspdf';
import { numberToHebrew } from '../utils/hebrewUtils';

export interface PdfMishnahEntry {
  headingEn: string;
  headingHe?: string;
  letterLabel?: string;
  he: string;
  en: string;
  explanation?: string;
}

export interface PdfExportOptions {
  filename: string;
  titleEn: string;
  titleHe?: string;
  subtitleEn?: string;
  dedicationHe?: string;
  dedicationEn?: string;
  entries: PdfMishnahEntry[];
  includeHebrew: boolean;
  includeEnglish: boolean;
  includeCommentary: boolean;
  hebrewFontFamily?: string;
  englishFontFamily?: string;
}

/**
 * Wraps text into lines that fit within maxWidth using the Canvas 2D measureText engine
 * (supports full Unicode Hebrew nikud + RTL shaping cleanly without external font embedding issues).
 */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split(/\n+/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let current = words[0];

    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }

  return lines;
}

/**
 * Generates a high-resolution, publication-grade multi-page PDF with full Hebrew (with Nikud)
 * and English typography rendered via native browser Canvas 2D text shaping into jsPDF.
 */
export async function exportMishnayotToPdf(options: PdfExportOptions): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback system serif fonts if offline before fonts loaded
    }
  }

  // A4 dimensions at 150 DPI equivalent (crisp & compact PDF file size)
  const PAGE_W = 1240;
  const PAGE_H = 1754;
  const MARGIN_X = 96;
  const MARGIN_TOP = 92;
  const MARGIN_BOTTOM = 96;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;

  const BG_COLOR = '#FBF9F5';
  const INK_PRIMARY = '#1C1917';
  const INK_SECONDARY = '#57534E';
  const INK_ACCENT = '#1E3A5F';
  const RULE_COLOR = '#DDD6CA';
  const COMMENTARY_BG = '#F3EFE7';

  const HE_FONT =
    options.hebrewFontFamily || '"Frank Ruhl Libre", "David", "Times New Roman", serif';
  const EN_FONT =
    options.englishFontFamily || '"Source Serif 4", Georgia, "Times New Roman", serif';
  const UI_FONT = '"Plus Jakarta Sans", -apple-system, sans-serif';

  const pages: HTMLCanvasElement[] = [];

  function createPage(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
    const canvas = document.createElement('canvas');
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    ctx.textBaseline = 'top';
    pages.push(canvas);
    return { canvas, ctx };
  }

  let { ctx } = createPage();
  let y = MARGIN_TOP;

  function ensureSpace(neededHeight: number) {
    if (y + neededHeight > PAGE_H - MARGIN_BOTTOM) {
      ({ ctx } = createPage());
      y = MARGIN_TOP;
    }
  }

  // Header Block
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';

  if (options.dedicationHe || options.dedicationEn) {
    // Memorial L'ilui Nishmat Header
    ctx.fillStyle = INK_ACCENT;
    ctx.font = `600 18px ${UI_FONT}`;
    ctx.fillText('MEMORIAL MISHNAYOT STUDY SHEET', PAGE_W / 2, y);
    y += 34;

    if (options.dedicationHe) {
      ctx.direction = 'rtl';
      ctx.fillStyle = INK_PRIMARY;
      ctx.font = `700 44px ${HE_FONT}`;
      ctx.fillText(options.dedicationHe, PAGE_W / 2, y);
      y += 62;
    }

    if (options.dedicationEn) {
      ctx.direction = 'ltr';
      ctx.fillStyle = INK_SECONDARY;
      ctx.font = `italic 24px ${EN_FONT}`;
      ctx.fillText(options.dedicationEn, PAGE_W / 2, y);
      y += 40;
    }
  } else {
    ctx.fillStyle = INK_ACCENT;
    ctx.font = `600 17px ${UI_FONT}`;
    ctx.fillText('SEDER MISHNAH', PAGE_W / 2, y);
    y += 30;

    if (options.titleHe) {
      ctx.direction = 'rtl';
      ctx.fillStyle = INK_PRIMARY;
      ctx.font = `700 40px ${HE_FONT}`;
      ctx.fillText(options.titleHe, PAGE_W / 2, y);
      y += 54;
    }

    ctx.direction = 'ltr';
    ctx.fillStyle = INK_PRIMARY;
    ctx.font = `600 30px ${EN_FONT}`;
    ctx.fillText(options.titleEn, PAGE_W / 2, y);
    y += 42;

    if (options.subtitleEn) {
      ctx.fillStyle = INK_SECONDARY;
      ctx.font = `400 19px ${UI_FONT}`;
      ctx.fillText(options.subtitleEn, PAGE_W / 2, y);
      y += 30;
    }
  }

  // Double hairline divider
  y += 10;
  ctx.strokeStyle = INK_ACCENT;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, y);
  ctx.lineTo(PAGE_W - MARGIN_X, y);
  ctx.stroke();
  ctx.strokeStyle = RULE_COLOR;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, y + 6);
  ctx.lineTo(PAGE_W - MARGIN_X, y + 6);
  ctx.stroke();
  y += 34;

  // Render Entries
  for (let idx = 0; idx < options.entries.length; idx++) {
    const entry = options.entries[idx];

    // Pre-measure heights to keep heading + first lines together
    ctx.font = `400 31px ${HE_FONT}`;
    const heLines =
      options.includeHebrew && entry.he ? wrapText(ctx, entry.he, CONTENT_W) : [];

    ctx.font = `400 22px ${EN_FONT}`;
    const enLines =
      options.includeEnglish && entry.en ? wrapText(ctx, entry.en, CONTENT_W) : [];

    ctx.font = `400 19px ${EN_FONT}`;
    const explLines =
      options.includeCommentary && entry.explanation
        ? wrapText(ctx, entry.explanation, CONTENT_W - 40)
        : [];

    const headingHeight = 42;
    const minFirstBlock =
      headingHeight +
      (heLines.length > 0 ? Math.min(3, heLines.length) * 46 + 16 : 0) +
      (enLines.length > 0 ? Math.min(2, enLines.length) * 33 : 0);

    ensureSpace(minFirstBlock);

    // Entry Heading Row
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = INK_ACCENT;
    ctx.font = `600 18px ${UI_FONT}`;
    const leftLabel = entry.letterLabel
      ? `${entry.letterLabel}   ·   ${entry.headingEn}`
      : entry.headingEn;
    ctx.fillText(leftLabel, MARGIN_X, y);

    if (entry.headingHe) {
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = INK_SECONDARY;
      ctx.font = `500 22px ${HE_FONT}`;
      ctx.fillText(entry.headingHe, PAGE_W - MARGIN_X, y - 3);
    }
    y += 34;

    // Hebrew text (RTL)
    if (heLines.length > 0) {
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = INK_PRIMARY;
      ctx.font = `400 31px ${HE_FONT}`;
      for (const line of heLines) {
        ensureSpace(48);
        ctx.fillText(line, PAGE_W - MARGIN_X, y);
        y += 46;
      }
      y += 14;
    }

    // English translation (LTR)
    if (enLines.length > 0) {
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.fillStyle = INK_PRIMARY;
      ctx.font = `400 22px ${EN_FONT}`;
      for (const line of enLines) {
        ensureSpace(36);
        ctx.fillText(line, MARGIN_X, y);
        y += 33;
      }
      y += 14;
    }

    // Commentary block
    if (explLines.length > 0) {
      const boxPadding = 20;
      const lineH = 29;
      const maxChunkLines = 18;
      let startIdx = 0;

      while (startIdx < explLines.length) {
        const remainingSpace = PAGE_H - MARGIN_BOTTOM - y - boxPadding * 2 - 28;
        const canFit = Math.max(4, Math.floor(remainingSpace / lineH));
        const take = Math.min(maxChunkLines, canFit, explLines.length - startIdx);
        const chunk = explLines.slice(startIdx, startIdx + take);
        const isFirstChunk = startIdx === 0;
        const boxH = boxPadding * 2 + (isFirstChunk ? 26 : 0) + chunk.length * lineH;

        ensureSpace(boxH + 12);

        ctx.fillStyle = COMMENTARY_BG;
        ctx.fillRect(MARGIN_X, y, CONTENT_W, boxH);
        ctx.strokeStyle = RULE_COLOR;
        ctx.lineWidth = 1;
        ctx.strokeRect(MARGIN_X, y, CONTENT_W, boxH);

        let innerY = y + boxPadding;
        ctx.direction = 'ltr';
        ctx.textAlign = 'left';

        if (isFirstChunk) {
          ctx.fillStyle = INK_ACCENT;
          ctx.font = `600 15px ${UI_FONT}`;
          ctx.fillText('COMMENTARY & EXPLANATION', MARGIN_X + 20, innerY);
          innerY += 26;
        }

        ctx.fillStyle = INK_SECONDARY;
        ctx.font = `400 19px ${EN_FONT}`;
        for (const line of chunk) {
          ctx.fillText(line, MARGIN_X + 20, innerY);
          innerY += lineH;
        }

        y += boxH + 16;
        startIdx += take;
      }
    }

    // Subtle divider between entries
    if (idx < options.entries.length - 1) {
      y += 8;
      if (y < PAGE_H - MARGIN_BOTTOM - 30) {
        ctx.strokeStyle = RULE_COLOR;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(MARGIN_X, y);
        ctx.lineTo(PAGE_W - MARGIN_X, y);
        ctx.stroke();
        y += 28;
      }
    }
  }

  // Stamp clean footers with page numbers onto every page
  const totalPages = pages.length;
  for (let p = 0; p < totalPages; p++) {
    const pCtx = pages[p].getContext('2d')!;
    const footerY = PAGE_H - 54;
    pCtx.strokeStyle = RULE_COLOR;
    pCtx.lineWidth = 1;
    pCtx.beginPath();
    pCtx.moveTo(MARGIN_X, footerY - 14);
    pCtx.lineTo(PAGE_W - MARGIN_X, footerY - 14);
    pCtx.stroke();

    pCtx.direction = 'ltr';
    pCtx.textAlign = 'left';
    pCtx.fillStyle = INK_SECONDARY;
    pCtx.font = `400 15px ${UI_FONT}`;
    pCtx.fillText('Seder Mishnah', MARGIN_X, footerY);

    pCtx.textAlign = 'right';
    pCtx.fillText(`Page ${p + 1} of ${totalPages}  ·  עמוד ${numberToHebrew(p + 1)}`, PAGE_W - MARGIN_X, footerY);
  }

  // Assemble PDF via jsPDF
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  for (let p = 0; p < pages.length; p++) {
    if (p > 0) doc.addPage();
    const imgData = pages[p].toDataURL('image/jpeg', 0.92);
    doc.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  }

  const safeName = options.filename.replace(/[^a-zA-Z0-9-_]+/g, '-').replace(/-+/g, '-');
  doc.save(`${safeName || 'seder-mishnah'}.pdf`);
}
