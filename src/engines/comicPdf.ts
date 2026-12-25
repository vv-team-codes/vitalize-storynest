// Comic-design PDF pages (user reference PDF 25 Dec 2026,
// Rithivk and the Kingdom of Talking Animals, 9 pages):
// - cover: full-page rich illustration, big title at the top
// - story pages: full-bleed illustration filling ~85% of the
//   page (speech bubbles baked at its top by the image model),
//   bottom cream strip with "N. Chapter Title", 2-line
//   narration and the page number at bottom-right
// - back: cream page, illustration, "The End", blurb
// No dark banner, no PAGE tag, no narration duplication.
import {
  PageBuilder, textWidth, wrapText,
  type JpegImage,
} from './dreamJobPdf';
import { COMIC_PAGE, comicBanner, comicNarration } from '../data/comicDesign';

const BLACK = '0.04 0.04 0.06';
const W: number = COMIC_PAGE.w;
const H: number = COMIC_PAGE.h;
const f = (n: number) => n.toFixed(2);

/** Per-page design variation (user 17:13 IST: not only yellow,
 * each image can have a different design style). Seeded
 * deterministically from book+page so re-download is stable. */
export interface ComicPalette { banner: string; narration: string; accent: string; name: string }
export const COMIC_PALETTES: ComicPalette[] = [
  { name: 'navy-gold', banner: '0.07 0.13 0.32', narration: '0.98 0.94 0.85', accent: '0.85 0.62 0.10' },
  { name: 'deep-teal', banner: '0.05 0.28 0.30', narration: '0.93 0.97 0.95', accent: '0.90 0.55 0.15' },
  { name: 'maroon-cream', banner: '0.38 0.10 0.14', narration: '0.99 0.95 0.88', accent: '0.80 0.60 0.15' },
  { name: 'forest', banner: '0.10 0.30 0.16', narration: '0.95 0.98 0.90', accent: '0.88 0.62 0.12' },
];
export function comicSeed(seed: string): number {
  let h = 2166136261;
  for (const c of seed) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export interface ComicStyle { palette: ComicPalette; bannerShape: number; narrationStyle: number; bubbleShape: number; bubblePos: number }
export function comicStyle(seed: string): ComicStyle {
  const h = comicSeed(seed);
  return {
    palette: COMIC_PALETTES[h % COMIC_PALETTES.length],
    bannerShape: (h >>> 3) % 3,
    narrationStyle: (h >>> 5) % 3,
    bubbleShape: (h >>> 7) % 3,
    bubblePos: (h >>> 9) % 3,
  };
}


function esc(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, (c) => (c === '—' || c === '–' || c === '•' ? '-' : ''));
}

/** Bold italic-skewed comic lettering (closest available face:
 * Helvetica-Bold sheared like reference comic type). */
function comicText(p: PageBuilder, str: string, x: number, y: number, size: number, color: string, skew = 0.16) {
  p.ops.push(`BT /F2 ${size} Tf ${color} rg 1 0 ${skew} 1 ${f(x)} ${f(y)} Tm (${esc(str)}) Tj ET`);
}

/** Full-bleed image, face-safe: focal point near image top kept
 * in upper page area so heads are never cut (Ch1/Ch4 fault). */
function imageFaceSafe(p: PageBuilder, names: string[], idx: number, img: JpegImage,
  boxX = 0, boxY = 0, boxW = W, boxH = H, focalTop = 0.14, zoom = 1) {
  const scale = Math.max(boxW / img.width, boxH / img.height) * zoom;
  const dw = img.width * scale; const dh = img.height * scale;
  const x = boxX + (boxW - dw) / 2;
  // Face (focalTop of image) sits at 78% of box height, clamped.
  let y = boxY + boxH * 0.78 - dh * (1 - focalTop);
  y = Math.min(boxY, Math.max(boxY + boxH - dh, y));
  p.ops.push(`q ${f(boxX)} ${f(boxY)} ${f(boxW)} ${f(boxH)} re W n`);
  p.ops.push(`q ${f(dw)} 0 0 ${f(dh)} ${f(x)} ${f(y)} cm /${names[idx]} Do Q`);
  p.ops.push('Q');
}

const CREAM = '0.984 0.965 0.918';
const BROWN = '0.23 0.16 0.10';
/** Small page number bottom-right in the cream strip (reference). */
function pageNumberText(p: PageBuilder, pageNumber: number) {
  const label = String(pageNumber);
  comicText(p, label, W - 26 - textWidth(label, 10, true), 14, 10, BROWN, 0);
}

export interface ComicPageInput {
  kind: 'cover' | 'chapter' | 'back' | 'text';
  title: string;
  paragraph: string;
  emotion?: string;
  chapterNumber?: number;
  kicker?: string;
  seed?: string;
  role?: string;
  dialogue?: string;
  language?: 'English';
}

/** Comic page image contained whole - never cropped, faces and
 * speech bubbles fully visible (23 Dec 2026 reference). */
export function comicImageBox(img: JpegImage, boxX: number, boxY: number, boxW: number, boxH: number) {
  const scale = Math.min(boxW / img.width, boxH / img.height);
  const w = img.width * scale; const h = img.height * scale;
  return { x: boxX + (boxW - w) / 2, y: boxY + (boxH - h) / 2, w, h };
}
/** Chapter page geometry (reference PDF): illustration fills
 * the top ~85% full-bleed; bottom cream strip (~15%) holds
 * "N. Chapter Title" + narration + page number bottom-right. */
export function chapterNarrationStrip() {
  const height = Math.round(H * 0.15); // ~126pt of 842
  return { bottom: 0, height, top: height };
}
export const PAGE_TAG_TOP = 24; // page-number baseline zone inside strip
/** One portrait comic page in the reference-PDF design. */
export function comicPage(
  imageNames: string[], imgIndex: number, img: JpegImage,
  input: ComicPageInput, pageNumber: number,
): string {
  void comicStyle(input.seed || `${input.kind}-${input.title}-${pageNumber}`); // seeded style kept for stability
  const p = new PageBuilder(imageNames);
  const M = 28;
  if (input.kind === 'cover') {
    // Reference cover: full-page rich illustration, big title top.
    imageFaceSafe(p, imageNames, imgIndex, img, 0, 0, W, H, 0.30);
    const lines = wrapText(input.title, 46, W - 72).slice(0, 3);
    let y = H - 64;
    for (const line of lines) {
      const size = Math.min(54, (W - 72) / Math.max(1, textWidth(line, 54, true)) * 54);
      const x = (W - textWidth(line, size, true)) / 2;
      comicText(p, line, x + 3, y - 3, size, '0.10 0.07 0.02', 0.04);
      comicText(p, line, x, y, size, '1 0.84 0.25', 0.04);
      y -= size + 10;
    }
    return p.build(); // no page number on the cover (reference)
  }
  if (input.kind === 'back') {
    // Reference back: cream page, illustration, The End, blurb.
    p.rect(0, 0, W, H, CREAM);
    imageFaceSafe(p, imageNames, imgIndex, img, M, 330, W - 2 * M, H - M - 330, 0.2);
    p.ops.push(`${BLACK} RG 2.4 w ${M} 330 ${f(W - 2 * M)} ${f(H - M - 330)} re S`);
    const end = 'The End';
    comicText(p, end, (W - textWidth(end, 34, true)) / 2, 272, 34, BROWN, 0.02);
    const lines = wrapText(comicNarration(input.paragraph, 34), 13, W - 2 * M - 24).slice(0, 5);
    let y = 236;
    for (const line of lines) {
      comicText(p, line, (W - textWidth(line, 13, true)) / 2, y, 13, BROWN, 0.02);
      y -= 20;
    }
    pageNumberText(p, pageNumber);
    return p.build();
  }
  if (input.kind === 'text') {
    // Dedication / About: cream page, plain title, text, picture.
    p.rect(0, 0, W, H, CREAM);
    const lines = wrapText(input.title, 26, W - 2 * M - 16).slice(0, 2);
    let y = H - M - 34;
    for (const line of lines) {
      comicText(p, line, (W - textWidth(line, 26, true)) / 2, y, 26, BROWN, 0.02);
      y -= 34;
    }
    const body = wrapText(input.paragraph, 13.5, W - 2 * M - 32).slice(0, 7);
    y -= 14;
    for (const line of body) { comicText(p, line, M + 16, y, 13.5, BROWN, 0.02); y -= 21; }
    const imgTop = y - 18;
    imageFaceSafe(p, imageNames, imgIndex, img, M, 64, W - 2 * M, imgTop - 64, 0.2);
    p.ops.push(`${BLACK} RG 2.4 w ${M} 64 ${f(W - 2 * M)} ${f(imgTop - 64)} re S`);
    pageNumberText(p, pageNumber);
    return p.build();
  }
  // Chapter (reference): full-bleed illustration ~85% of page,
  // bubbles baked at its top; cream strip below with chapter
  // title + narration (once only) + page number bottom-right.
  // No dark banner, no PAGE tag.
  const strip = chapterNarrationStrip();
  imageFaceSafe(p, imageNames, imgIndex, img, 0, strip.top, W, H - strip.top, 0.22);
  p.rect(0, 0, W, strip.top, CREAM);
  p.rect(0, strip.top - 2, W, 2, '0.85 0.78 0.62');
  const head = input.chapterNumber
    ? comicBanner(input.chapterNumber, input.title)
    : input.title;
  comicText(p, head, M, strip.top - 34, 17, BROWN, 0.02);
  const nlines = wrapText(comicNarration(input.paragraph, 30), 11.5, W - 2 * M - 36).slice(0, 3);
  let ny = strip.top - 58;
  for (const line of nlines) { comicText(p, line, M, ny, 11.5, BROWN, 0.02); ny -= 17; }
  pageNumberText(p, pageNumber);
  return p.build();
}
