// Storybook A4 PDF builder (client-side, no dependencies).
// Book structure (16 Dec 2026): front cover + story pages + back
// cover. Dedication/About removed; front and back covers use
// their OWN generated images (legacy books without them fall back
// to two different story pictures so they still open).

import type { StorybookCoverImages } from '../data/storybookImages';
import {
  CUSTOM_JOB_PATH_ID,
  DREAM_BOOK_IMAGE_SLOTS,
  customDreamPath,
  dreamBookSubtitle,
  dreamBookTitle,
  dreamChapters,
  dreamSlogan,
  type DreamGender,
  type DreamJob,
  type DreamPathSelection,
} from '../data/dreamJobs';

export const PAGE_W = 595.28; // A4 points
export const PAGE_H = 841.89;
export const MM = 2.83465;
export const NAVY = '0.078 0.149 0.302'; // #14264d
export const GOLD = '0.788 0.576 0.169'; // #c9932b
export const LIGHT = '0.957 0.969 0.988'; // #f4f7fc
export const GREY = '0.267 0.314 0.416'; // #44506a
export const SUB = '0.788 0.831 0.918'; // #c9d4ea
export const FOOT = '0.541 0.580 0.671'; // #8a94ab
export const PURPLE = '0.227 0.110 0.420'; // #3a1c6b chapter banner
export const CREAM = '0.984 0.965 0.918'; // #fbf6ea
export const YELLOW = '1 0.820 0.247'; // #ffd13f
export const WHITE = '1 1 1';
export const SHADOW = '0.078 0.043 0.180';

export interface JpegImage {
  bytes: Uint8Array;
  width: number;
  height: number;
}

export async function toJpeg(dataUrl: string, maxSide = 1100, quality = 0.88): Promise<JpegImage> {
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('image load failed'));
    img.src = dataUrl;
  });
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no canvas');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const jpegUrl = canvas.toDataURL('image/jpeg', quality);
  const b64 = jpegUrl.split(',')[1];
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { bytes, width: w, height: h };
}

// Helvetica advance widths (units of 1/1000 em) for printable ASCII.
const HELV_WIDTHS: Record<string, number> = {
  ' ': 278, '!': 278, '"': 355, '#': 556, '$': 556, '%': 889, '&': 667, "'": 222,
  '(': 333, ')': 333, '*': 389, '+': 584, ',': 278, '-': 333, '.': 278, '/': 278,
  '0': 556, '1': 556, '2': 556, '3': 556, '4': 556, '5': 556, '6': 556, '7': 556,
  '8': 556, '9': 556, ':': 278, ';': 278, '<': 584, '=': 584, '>': 584, '?': 556,
  '@': 1015, A: 667, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722,
  I: 278, J: 500, K: 667, L: 556, M: 833, N: 722, O: 778, P: 667, Q: 778,
  R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611,
  '[': 278, '\\': 278, ']': 278, '^': 469, _: 556, '`': 333, a: 556, b: 556,
  c: 500, d: 556, e: 556, f: 278, g: 556, h: 556, i: 222, j: 222, k: 500,
  l: 222, m: 833, n: 556, o: 556, p: 556, q: 556, r: 333, s: 500, t: 278,
  u: 556, v: 500, w: 722, x: 500, y: 500, z: 500, '{': 334, '|': 260,
  '}': 334, '~': 584,
};

export function textWidth(text: string, size: number, bold = false): number {
  let units = 0;
  for (const ch of text) units += /[\u0B80-\u0BFF]/.test(ch) ? 600 : (HELV_WIDTHS[ch] ?? 556);
  // Helvetica-Bold runs slightly wider than regular.
  return (units / 1000) * size * (bold ? 1.03 : 1);
}

export function wrapText(text: string, size: number, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const word of words) {
    const trial = cur ? `${cur} ${word}` : word;
    if (textWidth(trial, size) <= maxWidth || !cur) cur = trial;
    else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function pdfEscape(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, (ch) => (ch === '—' || ch === '–' ? '-' : ch === '•' ? '-' : ''));
}

type FontKey = 'F1' | 'F2' | 'F3'; // Helvetica, Helvetica-Bold, Helvetica-Oblique

// Embedded Tamil font hook (hybrid story task): when set, any
// text containing Tamil is written with /F4 glyph-id hex.
import { encodeWithFont, hasTamil, type TamilFont } from './tamilPdfFont';
let activeTamilFont: TamilFont | null = null;
export const setActiveTamilFont = (font: TamilFont | null): void => { activeTamilFont = font; };

export class PageBuilder {
  ops: string[] = [];
  constructor(private imageNames: string[]) {}

  rect(x: number, y: number, w: number, h: number, color: string) {
    this.ops.push(`${color} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  }

  text(str: string, x: number, y: number, font: FontKey, size: number, color: string) {
    if (activeTamilFont && hasTamil(str)) {
      this.ops.push(
        `BT /F4 ${size} Tf ${color} rg ${x.toFixed(2)} ${y.toFixed(2)} Td ${encodeWithFont(activeTamilFont, str)} Tj ET`,
      );
      return;
    }
    this.ops.push(
      `BT /${font} ${size} Tf ${color} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${pdfEscape(str)}) Tj ET`,
    );
  }

  centred(str: string, y: number, font: FontKey, size: number, color: string) {
    const w = textWidth(str, size, font === 'F2');
    this.text(str, (PAGE_W - w) / 2, y, font, size, color);
  }

  image(index: number, x: number, y: number, w: number, h: number) {
    this.ops.push(
      `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /${this.imageNames[index]} Do Q`,
    );
  }

  /** Image clipped to a box, covering it, top-aligned (keeps the face). */
  imageCoverTop(index: number, img: JpegImage, boxX: number, boxY: number, boxW: number, boxH: number) {
    const scale = Math.max(boxW / img.width, boxH / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    const x = boxX + (boxW - dw) / 2;
    const y = boxY + boxH - dh;
    this.ops.push(
      `q ${boxX.toFixed(2)} ${boxY.toFixed(2)} ${boxW.toFixed(2)} ${boxH.toFixed(2)} re W n`,
    );
    this.image(index, x, y, dw, dh);
    this.ops.push('Q');
  }

  /** Image clipped to a box, covering it, subject CENTRED with
   * face-safe headroom (user, 18 Dec 2026: PDF photos properly
   * centred, face not cropped/off-centre). Horizontal centre;
   * vertical focal point (face, ~38% from image top) placed at
   * 42% of box height, clamped so no empty edge shows. */
  imageCoverCentered(index: number, img: JpegImage, boxX: number, boxY: number, boxW: number, boxH: number) {
    const place = coverPlacement(img.width, img.height, boxW, boxH);
    this.ops.push(
      `q ${boxX.toFixed(2)} ${boxY.toFixed(2)} ${boxW.toFixed(2)} ${boxH.toFixed(2)} re W n`,
    );
    this.image(index, boxX + place.x, boxY + place.y, place.w, place.h);
    this.ops.push('Q');
  }

  /** Whole image inside a box (contain, centred) — never zoomed
   * or cropped into the subject. Returns drawn size in points. */
  imageContain(index: number, img: JpegImage, boxX: number, boxY: number, boxW: number, boxH: number) {
    const fit = fitContain(img.width, img.height, boxW, boxH);
    this.image(index, boxX + (boxW - fit.w) / 2, boxY + (boxH - fit.h) / 2, fit.w, fit.h);
    return fit;
  }

  circle(cx: number, cy: number, r: number, color: string) {
    const k = 0.5523 * r; const f = (n: number) => n.toFixed(2);
    this.ops.push(`${color} rg ${f(cx + r)} ${f(cy)} m ${f(cx + r)} ${f(cy + k)} ${f(cx + k)} ${f(cy + r)} ${f(cx)} ${f(cy + r)} c ` +
      `${f(cx - k)} ${f(cy + r)} ${f(cx - r)} ${f(cy + k)} ${f(cx - r)} ${f(cy)} c ` +
      `${f(cx - r)} ${f(cy - k)} ${f(cx - k)} ${f(cy - r)} ${f(cx)} ${f(cy - r)} c ` +
      `${f(cx + k)} ${f(cy - r)} ${f(cx + r)} ${f(cy - k)} ${f(cx + r)} ${f(cy)} c f`);
  }

  roundRect(x: number, y: number, w: number, h: number, r: number, color: string) {
    const k = 0.5523 * r;
    const f = (n: number) => n.toFixed(2);
    this.ops.push(
      `${color} rg ${f(x + r)} ${f(y)} m ${f(x + w - r)} ${f(y)} l ` +
      `${f(x + w - r + k)} ${f(y)} ${f(x + w)} ${f(y + r - k)} ${f(x + w)} ${f(y + r)} c ` +
      `${f(x + w)} ${f(y + h - r)} l ${f(x + w)} ${f(y + h - r + k)} ${f(x + w - r + k)} ${f(y + h)} ${f(x + w - r)} ${f(y + h)} c ` +
      `${f(x + r)} ${f(y + h)} l ${f(x + r - k)} ${f(y + h)} ${f(x)} ${f(y + h - r + k)} ${f(x)} ${f(y + h - r)} c ` +
      `${f(x)} ${f(y + r)} l ${f(x)} ${f(y + r - k)} ${f(x + r - k)} ${f(y)} ${f(x + r)} ${f(y)} c f`,
    );
  }

  /** Centred text with a soft shadow, written directly on the
   * illustration (cover title on the sky — never a box over the face). */
  centredShadow(str: string, y: number, font: FontKey, size: number, color: string) {
    const w = textWidth(str, size, font === 'F2');
    const x = (PAGE_W - w) / 2;
    this.text(str, x + 1.6, y - 1.6, font, size, SHADOW);
    this.text(str, x, y, font, size, color);
  }

  build(): string {
    return this.ops.join('\n');
  }
}

/** Contain-fit size: full picture visible, aspect preserved. */
export function fitContain(imgW: number, imgH: number, boxW: number, boxH: number): { w: number; h: number } {
  const scale = Math.min(boxW / imgW, boxH / imgH);
  return { w: imgW * scale, h: imgH * scale };
}

/** Cover-fit placement relative to the box: subject centred
 * horizontally; face focal point (38% from image top) aligned
 * to 42% of box height from the top, clamped to the box so the
 * picture always fills it with headroom above the face. */
export function coverPlacement(
  imgW: number, imgH: number, boxW: number, boxH: number, focalY = 0.38,
): { x: number; y: number; w: number; h: number } {
  const scale = Math.max(boxW / imgW, boxH / imgH);
  const w = imgW * scale;
  const h = imgH * scale;
  const x = (boxW - w) / 2;
  // PDF y grows upward: image top edge at y+h. Desired top edge
  // puts the focal point 42% down from the box top.
  const topEdge = boxH * (1 - 0.42) + focalY * h;
  const y = Math.min(0, Math.max(boxH - h, topEdge - h));
  return { x, y, w, h };
}

/** Balanced storyboard PDF picture boxes (mm, user 17 Dec 2026
 * 12:17 IST "image romba perusa varudhu" — too big in the PDF).
 * Was: story 184mm wide x ~201mm tall cover-zoomed, cover/back
 * full 210mm page width. Now noticeably smaller, centred with
 * comfortable margins, whole picture visible (contain). */
export const PDF_PICTURE_BOX_MM = {
  story: { w: 154, h: 168 },
  cover: { w: 168, h: 196 },
  back: { w: 164, h: 178 },
} as const;

// ---- Storybook format: front cover + story pages + back cover ----
// Cover (title in its own sky band, NO box over the face), story
// pages (purple chapter banner, short paragraph, large illustration
// filling the page), back cover (illustration on top, text on a
// cream panel below). Front/back covers are their own generated
// images; dedication/about pages no longer exist.

export interface BookPageText {
  kicker: string;
  heading: string;
  paragraph: string;
}

export function coverPage(
  imageNames: string[], imgIndex: number, img: JpegImage,
  kicker: string, titleLines: string[], subtitle: string, authorLine: string,
  compactPicture = false,
): string {
  const p = new PageBuilder(imageNames);
  // Title safe zone (Peter book, 16 Dec 2026): the title block sits
  // in its own deep-purple sky band at the top and the illustration
  // starts BELOW it, so title/subtitle can never overlay the
  // character's head, face or neck, whatever the picture shows.
  const titleZoneH = 62 * MM;
  const authorZoneH = 15 * MM;
  // Sky gradient band: stacked strips, deep purple to indigo.
  const bands = 24;
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    const r = 0.227 + (0.078 - 0.227) * t;
    const g = 0.110 + (0.149 - 0.110) * t;
    const b = 0.420 + (0.302 - 0.420) * t;
    p.rect(0, PAGE_H - titleZoneH + (titleZoneH / bands) * i, PAGE_W, titleZoneH / bands + 1,
      `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)}`);
  }
  if (compactPicture) {
    p.rect(0, authorZoneH, PAGE_W, PAGE_H - titleZoneH - authorZoneH, CREAM);
    const box = PDF_PICTURE_BOX_MM.cover;
    p.imageContain(imgIndex, img, (PAGE_W - box.w * MM) / 2,
      authorZoneH + (PAGE_H - titleZoneH - authorZoneH - box.h * MM) / 2, box.w * MM, box.h * MM);
  } else {
    p.imageCoverTop(imgIndex, img, 0, authorZoneH, PAGE_W, PAGE_H - titleZoneH - authorZoneH);
  }
  p.rect(0, 0, PAGE_W, authorZoneH, PURPLE);
  let y = PAGE_H - 15 * MM;
  p.centredShadow(kicker, y, 'F2', 11, YELLOW);
  y -= 14 * MM;
  titleLines.forEach((line, i) => {
    const size = line.length > 18 ? 27 : 34;
    p.centredShadow(line, y, 'F2', size, i === titleLines.length - 1 ? YELLOW : WHITE);
    y -= 13.5 * MM;
  });
  for (const line of wrapText(subtitle, 12.5, PAGE_W - 40 * MM)) {
    p.centredShadow(line, y, 'F3', 12.5, WHITE);
    y -= 6.5 * MM;
  }
  p.centred(authorLine, 5.5 * MM, 'F2', 12, WHITE);
  return p.build();
}

export function storyPage(
  imageNames: string[], imgIndex: number, img: JpegImage,
  page: BookPageText, footer: string, compactPicture = false,
): string {
  const p = new PageBuilder(imageNames);
  p.rect(0, 0, PAGE_W, PAGE_H, CREAM);
  const margin = 13 * MM;
  const bannerH = 25 * MM;
  const bannerY = PAGE_H - 12 * MM - bannerH;
  p.roundRect(margin, bannerY, PAGE_W - 2 * margin, bannerH, 5 * MM, PURPLE);
  p.centred(page.kicker, bannerY + bannerH - 9 * MM, 'F2', 9.5, YELLOW);
  const headingSize = page.heading.length > 24 ? 19 : 23;
  p.centred(page.heading, bannerY + 6.5 * MM, 'F2', headingSize, WHITE);
  const lines = wrapText(page.paragraph, 12.5, PAGE_W - 2 * margin - 6 * MM);
  let y = bannerY - 11 * MM;
  for (const line of lines) {
    p.centred(line, y, 'F1', 12.5, GREY);
    y -= 6.2 * MM;
  }
  const imgTop = y - 3 * MM;
  const imgBottom = 20 * MM;
  if (compactPicture) {
    const box = PDF_PICTURE_BOX_MM.story;
    const boxH = Math.min(box.h * MM, imgTop - imgBottom);
    p.imageContain(imgIndex, img, (PAGE_W - box.w * MM) / 2,
      imgBottom + (imgTop - imgBottom - boxH) / 2, box.w * MM, boxH);
  } else {
    p.imageCoverTop(imgIndex, img, margin, imgBottom, PAGE_W - 2 * margin, imgTop - imgBottom);
  }
  p.centred(footer, 12 * MM, 'F1', 9, FOOT);
  return p.build();
}

export function backCoverPage(
  imageNames: string[], imgIndex: number, img: JpegImage,
  headingLines: string[], blurb: string, taglines: string[], compactPicture = false,
): string {
  const p = new PageBuilder(imageNames);
  // Panel height fits the actual text so there is no large empty
  // space under it (Peter book back cover, 16 Dec 2026); the
  // illustration fills everything above the panel.
  const blurbLines = wrapText(blurb, 12.5, PAGE_W - 40 * MM);
  const panelH =
    14 * MM + headingLines.length * 11 * MM + 4 * MM +
    blurbLines.length * 7.4 * MM + 6 * MM +
    taglines.length * 7.5 * MM + 8 * MM + 12 * MM;
  p.rect(0, 0, PAGE_W, PAGE_H, CREAM);
  if (compactPicture) {
    const box = PDF_PICTURE_BOX_MM.back;
    const areaH = PAGE_H - panelH;
    const boxH = Math.min(box.h * MM, areaH - 8 * MM);
    p.imageContain(imgIndex, img, (PAGE_W - box.w * MM) / 2,
      panelH + (areaH - boxH) / 2, box.w * MM, boxH);
  } else {
    p.imageCoverTop(imgIndex, img, 0, panelH, PAGE_W, PAGE_H - panelH);
  }
  let y = panelH - 15 * MM;
  headingLines.forEach((line, i) => {
    p.centred(line, y, 'F2', 22, i === headingLines.length - 1 ? GOLD : PURPLE);
    y -= 11 * MM;
  });
  y -= 4 * MM;
  for (const line of blurbLines) {
    p.centred(line, y, 'F1', 12.5, GREY);
    y -= 7.4 * MM;
  }
  y -= 6 * MM;
  for (const line of taglines) {
    p.centred(line, y, 'F3', 12.5, PURPLE);
    y -= 7.5 * MM;
  }
  y -= 4 * MM;
  p.rect(PAGE_W / 2 - 15 * MM, y, 30 * MM, 0.8 * MM, GOLD);
  p.centred('ekiddy.com', y - 8 * MM, 'F2', 10.5, FOOT);
  return p.build();
}

export async function buildDreamJobPdf(
  job: DreamJob,
  name: string,
  gender: DreamGender,
  stageImages: string[],
  covers?: StorybookCoverImages,
  options?: { storyPages?: number; pathId?: string; pathIdea?: string },
): Promise<Blob> {
  const storyPages = options?.storyPages ?? stageImages.length;
  if (stageImages.length !== storyPages || storyPages < 5 || storyPages > 15) {
    throw new Error(`A dream job book needs ${storyPages} story pictures (5 to 15 story pages).`);
  }
  const pathSelection: DreamPathSelection = options?.pathId === CUSTOM_JOB_PATH_ID
    ? customDreamPath(options?.pathIdea || '')
    : (options?.pathId || null);
  const chapters = dreamChapters(job, pathSelection, storyPages);
  const images: JpegImage[] = [];
  for (const src of stageImages) images.push(await toJpeg(src));
  // Own cover images appended after the story pictures; legacy
  // books (no saved covers) fall back to different stage pictures.
  let coverIndex = Math.min(DREAM_BOOK_IMAGE_SLOTS.cover, stageImages.length - 1);
  let backIndex = Math.min(DREAM_BOOK_IMAGE_SLOTS.back, stageImages.length - 1);
  if (coverIndex === backIndex) backIndex = Math.max(0, coverIndex - 1);
  if (covers?.coverImage) { images.push(await toJpeg(covers.coverImage)); coverIndex = images.length - 1; }
  if (covers?.backCoverImage) { images.push(await toJpeg(covers.backCoverImage)); backIndex = images.length - 1; }
  const imageNames = images.map((_, i) => `Im${i + 1}`);
  const child = name.trim() || 'Little Dreamer';
  const totalPages = storyPages + 2;
  const pages: string[] = [
    coverPage(
      imageNames, coverIndex, images[coverIndex],
      'A  P E R S O N A L I S E D   D R E A M   S T O R Y B O O K',
      ['LITTLE DREAMER', `TO ${job.title.toUpperCase()}`],
      dreamBookSubtitle(job),
      `A storybook starring ${child}`,
    ),
    ...chapters.map((chapter, i) =>
      storyPage(
        imageNames, i, images[i],
        {
          kicker: `CHAPTER ${i + 1}  -  ${chapter.stage.toUpperCase()}`,
          heading: chapter.heading,
          paragraph: chapter.paragraph(name, gender),
        },
        `${dreamBookTitle(job)}  -  Story page ${i + 1} of ${storyPages}  -  Book page ${i + 2} of ${totalPages}`,
      ),
    ),
    backCoverPage(
      imageNames, backIndex, images[backIndex],
      ['READY TO DREAM WITH', `${child.toUpperCase()}?`],
      `Follow ${child} from a small school dream to becoming a ${job.title}, helping ${job.help}. A heart-warming story about study, patience and never giving up.`,
      dreamSlogan(job).split('\n').map((l) => l.charAt(0) + l.slice(1).toLowerCase()),
    ),
  ];
  return assemblePdf(pages, images, imageNames, dreamBookTitle(job));
}

export function assemblePdf(
  pageContents: string[],
  images: JpegImage[],
  imageNames: string[],
  title: string,
  pageSize: { w: number; h: number } = { w: PAGE_W, h: PAGE_H },
  tamilFont?: TamilFont | null,
): Blob {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (data: Uint8Array | string) => {
    const bytes = typeof data === 'string' ? encoder.encode(data) : data;
    chunks.push(bytes);
    length += bytes.length;
  };

  // Object plan: 1 catalog, 2 pages, 3-5 fonts, then images, then
  // page+content pairs.
  const fontIds = [3, 4, 5];
  const imageIds = images.map((_, i) => 6 + i);
  const firstPageId = 6 + images.length;
  const pageIds = pageContents.map((_, i) => firstPageId + i * 2);
  const contentIds = pageContents.map((_, i) => firstPageId + i * 2 + 1);
  const tamilBase = firstPageId + pageContents.length * 2;
  const totalObjects = tamilBase - 1 + (tamilFont ? 5 : 0);

  const writeObject = (id: number, body: (pushFn: typeof push) => void) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    body(push);
    push('\nendobj\n');
  };

  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  writeObject(1, (p) => p('<< /Type /Catalog /Pages 2 0 R >>'));
  writeObject(2, (p) =>
    p(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`),
  );
  const fontNames = ['Helvetica', 'Helvetica-Bold', 'Helvetica-Oblique'];
  fontIds.forEach((id, i) => {
    writeObject(id, (p) =>
      p(`<< /Type /Font /Subtype /Type1 /BaseFont /${fontNames[i]} /Encoding /WinAnsiEncoding >>`),
    );
  });
  images.forEach((img, i) => {
    writeObject(imageIds[i], (p) => {
      p(
        `<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} ` +
          `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.bytes.length} >>\nstream\n`,
      );
      p(img.bytes);
      p('\nendstream');
    });
  });
  const resources =
    `<< /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R${tamilFont ? ` /F4 ${tamilBase} 0 R` : ''} >> /XObject << ` +
    imageNames.map((n, i) => `/${n} ${imageIds[i]} 0 R`).join(' ') +
    ' >> >>';
  pageContents.forEach((content, i) => {
    writeObject(pageIds[i], (p) =>
      p(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageSize.w} ${pageSize.h}] ` +
          `/Resources ${resources} /Contents ${contentIds[i]} 0 R >>`,
      ),
    );
    const bytes = encoder.encode(content);
    writeObject(contentIds[i], (p) => {
      p(`<< /Length ${bytes.length} >>\nstream\n`);
      p(bytes);
      p('\nendstream');
    });
  });

  if (tamilFont) {
    // Type0 font -> CIDFontType2 -> FontDescriptor -> FontFile2,
    // plus ToUnicode CMap (objects tamilBase..tamilBase+3).
    writeObject(tamilBase, (p) => p(
      `<< /Type /Font /Subtype /Type0 /BaseFont /NotoSansTamil /Encoding /Identity-H ` +
      `/DescendantFonts [${tamilBase + 1} 0 R] /ToUnicode ${tamilBase + 4} 0 R >>`));
    writeObject(tamilBase + 1, (p) => p(
      `<< /Type /Font /Subtype /CIDFontType2 /BaseFont /NotoSansTamil ` +
      `/CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> ` +
      `/FontDescriptor ${tamilBase + 2} 0 R /DW 600 /W [${tamilFont.widths}] >>`));
    writeObject(tamilBase + 2, (p) => p(
      `<< /Type /FontDescriptor /FontName /NotoSansTamil /Flags 4 ` +
      `/FontBBox [-100 -300 1200 1100] /Ascent 900 /Descent -300 /CapHeight 700 /StemV 80 ` +
      `/FontFile2 ${tamilBase + 3} 0 R >>`));
    writeObject(tamilBase + 3, (p) => {
      p(`<< /Length ${tamilFont.bytes.length} /Length1 ${tamilFont.bytes.length} >>\nstream\n`);
      p(tamilFont.bytes);
      p('\nendstream');
    });
    const cmapBytes = encoder.encode(tamilFont.toUnicode);
    writeObject(tamilBase + 4, (p) => {
      p(`<< /Length ${cmapBytes.length} >>\nstream\n`);
      p(cmapBytes);
      p('\nendstream');
    });
  }
  const xrefAt = length;
  let xref = `xref\n0 ${totalObjects + 1}\n0000000000 65535 f \n`;
  for (let id = 1; id <= totalObjects; id++) {
    xref += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  }
  push(xref);
  push(
    `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R /Info << /Title (${pdfEscape(title)}) >> >>\n` +
      `startxref\n${xrefAt}\n%%EOF\n`,
  );

  return new Blob(chunks as BlobPart[], { type: 'application/pdf' });
}

// ---- FB reference-video storyboard PDF design (user 17 Dec 2026
// 19:33 IST "FB VIDEO LA IRUTHA MARI DESIG KONDU VA"): cream
// page, wide margins, dark purple pill banner with chapter title
// only, white rounded paragraph card, WIDE picture below filling
// to the footer, small gold page-number circle at picture
// bottom-right. Dedication/About: heading + paragraph + wide
// picture. Back cover: picture top, blurb below on cream.
// Cover: full-page picture, cream title card at top. Total =
// story pages + 4. Original ekiddy branding/text only; the
// premium side milestone/quote/journey cards are removed.

export const REF_PICTURE_MM = { w: 178, h: 190 } as const;

/** Vertical layout (mm from page top) for a story page. Exported
 * for geometry tests: wide picture fills to the footer, no
 * large empty cream area (user 17 Dec 2026 18:07 IST). */
export function refStoryLayout(paragraphLines: number, extraLines = 0, hasStageLine = false) {
  const pageH = 297;
  const top = 12; const bannerH = hasStageLine ? 17 : 13; const gap = 5;
  const cardH = (paragraphLines + extraLines) * 6 + 13;
  const footerH = 16;
  const pictureH = pageH - top - bannerH - gap - cardH - gap - footerH;
  const contentBottom = top + bannerH + gap + cardH + gap + pictureH;
  return { pageH, top, bannerH, gap, cardH, pictureH, pictureW: 178, contentBottom };
}

const CARD_BORDER = '0.898 0.792 0.541'; // soft gold border

function centredLines(
  p: PageBuilder, lines: string[], topY: number, font: FontKey, size: number,
  color: string, leadingMm: number,
): number {
  let y = topY;
  for (const line of lines) { p.centred(line, y, font, size, color); y -= leadingMm * MM; }
  return y;
}

/** Wide picture with a thin gold border, cover-cropped
 * top-aligned so the face at the top is never cut. */
function widePicture(
  p: PageBuilder, imgIndex: number, img: JpegImage,
  x: number, y: number, w: number, h: number,
) {
  p.rect(x - 0.8 * MM, y - 0.8 * MM, w + 1.6 * MM, h + 1.6 * MM, CARD_BORDER);
  p.imageCoverCentered(imgIndex, img, x, y, w, h);
}

function paragraphCard(
  p: PageBuilder, x: number, y: number, w: number, lines: string[],
  milestoneLines: string[] = [], quoteLines: string[] = [],
) {
  const extra = milestoneLines.length + quoteLines.length
    + (milestoneLines.length ? 1 : 0) + (quoteLines.length ? 1 : 0);
  const cardH = ((lines.length + extra) * 6 + 13) * MM;
  p.roundRect(x, y, w, cardH, 4 * MM, CARD_BORDER);
  p.roundRect(x + 0.5 * MM, y + 0.5 * MM, w - 1 * MM, cardH - 1 * MM, 3.6 * MM, WHITE);
  let cy = centredLines(p, lines, y + cardH - 10 * MM, 'F1', 11.5, GREY, 6);
  if (milestoneLines.length) {
    cy -= 1 * MM;
    p.rect(x + w / 2 - 12 * MM, cy + 3.2 * MM, 24 * MM, 0.7 * MM, GOLD);
    cy -= 3 * MM;
    cy = centredLines(p, milestoneLines, cy, 'F2', 11.5, PURPLE, 6);
  }
  if (quoteLines.length) {
    cy -= 1 * MM;
    centredLines(p, quoteLines, cy, 'F3', 11.5, PURPLE, 6);
  }
  return cardH;
}

export function refCoverPage(
  imageNames: string[], imgIndex: number, img: JpegImage,
  kicker: string, titleLines: string[], subtitle: string, authorLine: string,
): string {
  const p = new PageBuilder(imageNames);
  // Full-page illustration (reference cover), cream title card
  // centred at the top, author pill at the bottom.
  p.imageCoverTop(imgIndex, img, 0, 0, PAGE_W, PAGE_H);
  const cardW = 158 * MM;
  const subLines = wrapText(subtitle, 12.5, cardW - 18 * MM);
  const cardH = (10 + titleLines.length * 11.5 + subLines.length * 6 + 6) * MM;
  const cardX = (PAGE_W - cardW) / 2;
  const cardY = PAGE_H - 12 * MM - cardH;
  p.roundRect(cardX, cardY, cardW, cardH, 5 * MM, CARD_BORDER);
  p.roundRect(cardX + 0.6 * MM, cardY + 0.6 * MM, cardW - 1.2 * MM, cardH - 1.2 * MM, 4.5 * MM, CREAM);
  let y = PAGE_H - 19 * MM;
  p.centred(kicker, y, 'F2', 10.5, PURPLE);
  y -= 5 * MM;
  p.rect(PAGE_W / 2 - 12 * MM, y, 24 * MM, 0.8 * MM, GOLD);
  y -= 10.5 * MM;
  titleLines.forEach((line, i) => {
    const size = line.length > 18 ? 27 : 34;
    p.centred(line, y, 'F2', size, i === titleLines.length - 1 ? GOLD : PURPLE);
    y -= 11.5 * MM;
  });
  y += 2.5 * MM;
  for (const line of subLines) { p.centred(line, y, 'F3', 12.5, GREY); y -= 6.5 * MM; }
  const pillW = Math.min(PAGE_W - 30 * MM, textWidth(authorLine, 13, true) + 22 * MM);
  p.roundRect((PAGE_W - pillW) / 2, 9 * MM, pillW, 11 * MM, 5.5 * MM, PURPLE);
  p.centred(authorLine, 12.8 * MM, 'F2', 13, WHITE);
  return p.build();
}

function refTextPage(
  imageNames: string[], imgIndex: number, img: JpegImage,
  heading: string, paragraph: string, footer: string, quote = '',
): string {
  const p = new PageBuilder(imageNames);
  p.rect(0, 0, PAGE_W, PAGE_H, CREAM);
  const margin = 16 * MM;
  const w = PAGE_W - 2 * margin;
  p.centred(heading, PAGE_H - 20 * MM, 'F2', 20, PURPLE);
  p.rect(PAGE_W / 2 - 15 * MM, PAGE_H - 24.5 * MM, 30 * MM, 0.9 * MM, GOLD);
  const lines = paragraph.split(/\n\n+/).flatMap((para, i) =>
    [...(i ? [''] : []), ...wrapText(para, 11.5, w - 12 * MM)]);
  const quoteLines = quote ? wrapText(`"${quote}"`, 11.5, w - 12 * MM) : [];
  const extra = quoteLines.length + (quoteLines.length ? 1 : 0);
  const cardH = ((lines.length + extra) * 6 + 13) * MM;
  const cardY = PAGE_H - 30 * MM - cardH;
  paragraphCard(p, margin, cardY, w, lines, [], quoteLines);
  const picTop = cardY - 6 * MM;
  const picY = 18 * MM;
  widePicture(p, imgIndex, img, margin, picY, w, picTop - picY);
  p.centred(footer, 10 * MM, 'F2', 10.5, FOOT);
  return p.build();
}

export function refDedicationPage(
  imageNames: string[], imgIndex: number, img: JpegImage, childName: string,
): string {
  return refTextPage(imageNames, imgIndex, img, 'A SPECIAL DEDICATION',
    `This book is dedicated to ${childName}, whose brave, curious and imaginative heart makes every day an adventure. Inside these pages, a small dream grows step by step - through studying, practising, falling down and getting up again - until it becomes a real and wonderful future.\n\nMay you always be kind, bold and full of wonder, ${childName}. May every dream you hold grow a little closer each day, and may you always remember that the hero of this story was you, from the very first page to the last.`,
    'ekiddy.com', 'Dream big, study with patience, and never give up.');
}

export function refAboutPage(
  imageNames: string[], imgIndex: number, img: JpegImage, childName: string,
): string {
  return refTextPage(imageNames, imgIndex, img, 'ABOUT THE AUTHOR',
    `${childName} is the hero of this story, created with ekiddy.com. Every ekiddy storybook is made from a child's own photo, so the hero on every page is the child themselves, growing up page by page into the future they dream of.\n\nThis book teaches that dreams need patience, that hard lessons become easier with practice, and that real success means helping others along the way. It is a keepsake story to read again and again, and to share with everyone who believes in ${childName}.`,
    'ekiddy.com', 'Every child is the hero of their own story.');
}

export interface RefStoryExtras {
  footer?: string;
  milestone?: string;
  quote?: string;
  stageLine?: string;
}

export function refStoryPage(
  imageNames: string[], imgIndex: number, img: JpegImage,
  heading: string, paragraph: string, pageNumber: number,
  extras: RefStoryExtras = {},
): string {
  const p = new PageBuilder(imageNames);
  p.rect(0, 0, PAGE_W, PAGE_H, CREAM);
  const margin = 16 * MM;
  const w = PAGE_W - 2 * margin;
  const lines = wrapText(paragraph, 11.5, w - 12 * MM);
  const milestoneLines = extras.milestone
    ? wrapText(`Milestone: ${extras.milestone}`, 11.5, w - 12 * MM) : [];
  const quoteLines = extras.quote
    ? wrapText(`"${extras.quote}"`, 11.5, w - 12 * MM) : [];
  const extraLines = milestoneLines.length + quoteLines.length
    + (milestoneLines.length ? 1 : 0) + (quoteLines.length ? 1 : 0);
  const L = refStoryLayout(lines.length, extraLines, Boolean(extras.stageLine));
  // Dark purple pill banner: chapter title + chapter/age line.
  const bannerY = PAGE_H - (L.top + L.bannerH) * MM;
  p.roundRect(margin, bannerY, w, L.bannerH * MM, (L.bannerH / 2) * MM, PURPLE);
  if (extras.stageLine) {
    p.centred(heading.toUpperCase(), bannerY + 9.2 * MM, 'F2',
      heading.length > 30 ? 14 : 16, WHITE);
    p.centred(extras.stageLine.toUpperCase(), bannerY + 3.4 * MM, 'F2', 9.5, GOLD);
  } else {
    p.centred(heading.toUpperCase(), bannerY + 4.4 * MM, 'F2',
      heading.length > 30 ? 14 : 16, WHITE);
  }
  // White rounded paragraph card with milestone + quote lines.
  const cardY = bannerY - L.gap * MM - L.cardH * MM;
  paragraphCard(p, margin, cardY, w, lines, milestoneLines, quoteLines);
  // Wide picture below, filling to the footer.
  const picY = 16 * MM;
  const picH = L.pictureH * MM;
  widePicture(p, imgIndex, img, margin, picY, w, picH);
  // Small gold page-number circle at picture bottom-right.
  const cx = margin + w - 9 * MM; const cy = picY + 9 * MM;
  p.circle(cx, cy, 6.8 * MM, WHITE);
  p.circle(cx, cy, 6 * MM, GOLD);
  p.text(String(pageNumber), cx - textWidth(String(pageNumber), 12.5, true) / 2,
    cy - 1.8 * MM, 'F2', 12.5, WHITE);
  p.centred(extras.footer || 'ekiddy.com', 8 * MM, 'F1', 9, FOOT);
  return p.build();
}

export function refBackCoverPage(
  imageNames: string[], imgIndex: number, img: JpegImage,
  headingLines: string[], blurb: string, taglines: string[],
): string {
  const p = new PageBuilder(imageNames);
  p.rect(0, 0, PAGE_W, PAGE_H, CREAM);
  const margin = 16 * MM;
  const w = PAGE_W - 2 * margin;
  // Picture top, blurb below on cream (reference back cover).
  const blurbLines = wrapText(blurb, 11.5, w - 12 * MM);
  const textH = (headingLines.length * 11 + 8 + blurbLines.length * 6
    + taglines.length * 8 + 22) * MM;
  const picY = textH + 8 * MM;
  const picTop = PAGE_H - 14 * MM;
  widePicture(p, imgIndex, img, margin, picY, w, picTop - picY);
  let y = picY - 13 * MM;
  headingLines.forEach((line, i) => {
    p.centred(line, y, 'F2', 22, i === headingLines.length - 1 ? GOLD : PURPLE);
    y -= 11 * MM;
  });
  y -= 3 * MM;
  for (const line of blurbLines) { p.centred(line, y, 'F1', 11.5, GREY); y -= 6 * MM; }
  y -= 4 * MM;
  for (const line of taglines) {
    for (const wl of wrapText(line, 12.5, w - 12 * MM)) {
      p.centred(wl, y, 'F3', 12.5, PURPLE); y -= 7 * MM;
    }
  }
  p.rect(PAGE_W / 2 - 12 * MM, 16.5 * MM, 24 * MM, 0.7 * MM, GOLD);
  p.centred('ekiddy.com', 10 * MM, 'F2', 11, FOOT);
  return p.build();
}
