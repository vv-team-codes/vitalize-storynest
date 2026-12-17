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
  for (const ch of text) units += HELV_WIDTHS[ch] ?? 556;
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

export class PageBuilder {
  ops: string[] = [];
  constructor(private imageNames: string[]) {}

  rect(x: number, y: number, w: number, h: number, color: string) {
    this.ops.push(`${color} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  }

  text(str: string, x: number, y: number, font: FontKey, size: number, color: string) {
    this.ops.push(
      `BT /${font} ${size} Tf ${color} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${pdfEscape(str)}) Tj ET`,
    );
  }

  centred(str: string, y: number, font: FontKey, size: number, color: string) {
    const w = textWidth(pdfEscape(str), size, font === 'F2');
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
    const w = textWidth(pdfEscape(str), size, font === 'F2');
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
  const totalObjects = firstPageId + pageContents.length * 2 - 1;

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
    `<< /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> /XObject << ` +
    imageNames.map((n, i) => `/${n} ${imageIds[i]} 0 R`).join(' ') +
    ' >> >>';
  pageContents.forEach((content, i) => {
    writeObject(pageIds[i], (p) =>
      p(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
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

// ---- Reference-format storyboard PDF (user reference video,
// 17 Dec 2026: 14 pages for 10 story pages; premium design +
// no empty space, user 17 Dec 2026 18:07 IST "PDF super ha
// nalla design oda varanum" / "empty space varuthu"). Original
// ekiddy branding/text; structure: full-page cover, dedication,
// story pages (purple pill chapter title + age badge, white
// paragraph card, large framed picture, milestone card, quote
// card, gold page-number circle, footer), about, back cover.
// Total = story pages + 4. Every page is composed top-to-bottom
// so content reaches the footer — no large empty cream area.

export const REF_PICTURE_MM = { w: 94, h: 208 } as const;

/** Vertical layout (mm from page top) for a story page. Exported
 * for geometry tests: content must fill the A4 page. */
export function refStoryLayout(paragraphLines: number) {
  const pageH = 297;
  const top = 11; const bannerH = 15; const gap = 5;
  const cardH = paragraphLines * 6.8 + 10;
  const footerH = 12;
  const fixed = top + bannerH + gap + cardH + gap + footerH;
  // Whole image-only panel is a tall portrait (~0.5 ratio): the
  // picture sits in a tall frame beside milestone/quote cards.
  const pictureH = Math.max(150, Math.min(208, pageH - fixed));
  const milestoneH = Math.round(pictureH * 0.36);
  const quoteH = Math.round(pictureH * 0.36);
  const contentBottom = fixed + pictureH; // mm from top
  return { pageH, top, bannerH, cardH, pictureH, pictureW: 94, milestoneH, quoteH, contentBottom };
}

const SHADOW_SOFT = '0.855 0.800 0.922'; // pale lavender shadow
const CARD_BORDER = '0.898 0.792 0.541'; // soft gold border
const MATTE = '0.165 0.075 0.337'; // deep purple picture matte

/** Decorative corner accents + thin gold frame on cream pages. */
function pageChrome(p: PageBuilder) {
  const m = 6 * MM;
  // thin gold inner frame
  p.rect(m, PAGE_H - m - 0.45 * MM, PAGE_W - 2 * m, 0.45 * MM, CARD_BORDER);
  p.rect(m, m, PAGE_W - 2 * m, 0.45 * MM, CARD_BORDER);
  p.rect(m, m, 0.45 * MM, PAGE_H - 2 * m, CARD_BORDER);
  p.rect(PAGE_W - m - 0.45 * MM, m, 0.45 * MM, PAGE_H - 2 * m, CARD_BORDER);
  // corner dots
  for (const [cx, cy] of [[m, PAGE_H - m], [PAGE_W - m, PAGE_H - m], [m, m], [PAGE_W - m, m]] as const) {
    p.circle(cx, cy, 1.7 * MM, GOLD);
    p.circle(cx, cy, 0.8 * MM, PURPLE);
  }
}

/** White rounded card with soft shadow + gold border. */
function card(p: PageBuilder, x: number, y: number, w: number, h: number, fill = WHITE) {
  p.roundRect(x + 1.2 * MM, y - 1.2 * MM, w, h, 5 * MM, SHADOW_SOFT);
  p.roundRect(x, y, w, h, 5 * MM, CARD_BORDER);
  p.roundRect(x + 0.55 * MM, y + 0.55 * MM, w - 1.1 * MM, h - 1.1 * MM, 4.6 * MM, fill);
}

/** Large framed picture: purple matte + gold inner border, whole
 * crop visible (contain) so the face is never cut at the top
 * (user screenshot 17 Dec 2026: face cropped, page empty). */
function pictureFrame(
  p: PageBuilder, imgIndex: number, img: JpegImage,
  x: number, y: number, w: number, h: number,
) {
  p.roundRect(x + 1.4 * MM, y - 1.4 * MM, w, h, 6 * MM, SHADOW_SOFT);
  p.roundRect(x, y, w, h, 6 * MM, MATTE);
  p.roundRect(x + 1.6 * MM, y + 1.6 * MM, w - 3.2 * MM, h - 3.2 * MM, 5 * MM, GOLD);
  const ix = x + 2.6 * MM; const iy = y + 2.6 * MM;
  const iw = w - 5.2 * MM; const ih = h - 5.2 * MM;
  p.rect(ix, iy, iw, ih, CREAM);
  p.imageContain(imgIndex, img, ix, iy, iw, ih);
  // gold corner studs on the frame
  for (const [cx, cy] of [[x + 4 * MM, y + h - 4 * MM], [x + w - 4 * MM, y + h - 4 * MM],
    [x + 4 * MM, y + 4 * MM], [x + w - 4 * MM, y + 4 * MM]] as const) {
    p.circle(cx, cy, 1.5 * MM, GOLD);
  }
}

/** Left-column picture sized to the crop's real aspect (new
 * image-only panels are tall portraits and fill the row; old
 * saved books have wider crops, so a content card fills the
 * space under the frame instead of empty cream). */
function leftColumnPicture(
  p: PageBuilder, imgIndex: number, img: JpegImage,
  x: number, rowTop: number, w: number, rowH: number,
  fillerTitle: string, fillerBody: string,
) {
  const ratio = img.width / Math.max(1, img.height);
  const frameH = Math.min(rowH, (w - 5.2 * MM) / ratio + 5.2 * MM);
  pictureFrame(p, imgIndex, img, x, rowTop - frameH, w, frameH);
  const rest = rowH - frameH - 5 * MM;
  if (rest > 24 * MM) {
    const y = rowTop - rowH;
    card(p, x, y, w, rest, PURPLE);
    const tw = textWidth(fillerTitle, 10, true);
    p.text(fillerTitle, x + (w - tw) / 2, y + rest - 11 * MM, 'F2', 10, YELLOW);
    p.rect(x + w / 2 - 9 * MM, y + rest - 14.5 * MM, 18 * MM, 0.7 * MM, GOLD);
    let ty = y + rest - 23 * MM;
    for (const wl of wrapText(fillerBody, 12.5, w - 12 * MM)) {
      const lw = textWidth(wl, 12.5);
      p.text(wl, x + (w - lw) / 2, ty, 'F1', 12.5, WHITE);
      ty -= 7.4 * MM;
    }
    ty -= 6 * MM;
    for (const step of ['DREAM', 'STUDY', 'TRAIN', 'HELP', 'SHINE']) {
      if (ty < y + 18 * MM) break;
      p.circle(x + w / 2, ty + 1.4 * MM, 1.6 * MM, GOLD);
      const sw = textWidth(step, 10.5, true);
      p.text(step, x + (w - sw) / 2, ty - 5.5 * MM, 'F2', 10.5, YELLOW);
      ty -= 15 * MM;
    }
    for (let i = -1; i <= 1; i++) p.circle(x + w / 2 + i * 9 * MM, y + 9 * MM, 1.8 * MM, GOLD);
  }
  return frameH;
}

function centredLines(
  p: PageBuilder, lines: string[], topY: number, font: FontKey, size: number,
  color: string, leadingMm: number,
): number {
  let y = topY;
  for (const line of lines) { p.centred(line, y, font, size, color); y -= leadingMm * MM; }
  return y;
}

export function refCoverPage(
  imageNames: string[], imgIndex: number, img: JpegImage,
  kicker: string, titleLines: string[], subtitle: string, authorLine: string,
): string {
  const p = new PageBuilder(imageNames);
  const bandH = 66 * MM;
  p.imageCoverTop(imgIndex, img, 0, 0, PAGE_W, PAGE_H - bandH);
  p.rect(0, PAGE_H - bandH, PAGE_W, bandH, PURPLE);
  p.rect(0, PAGE_H - bandH - 1.1 * MM, PAGE_W, 1.1 * MM, GOLD);
  // gold frame inset over the full-page art
  const m = 5 * MM;
  p.rect(m, PAGE_H - m - 0.7 * MM, PAGE_W - 2 * m, 0.7 * MM, GOLD);
  p.rect(m, m, PAGE_W - 2 * m, 0.7 * MM, GOLD);
  p.rect(m, m, 0.7 * MM, PAGE_H - 2 * m, GOLD);
  p.rect(PAGE_W - m - 0.7 * MM, m, 0.7 * MM, PAGE_H - 2 * m, GOLD);
  let y = PAGE_H - 15 * MM;
  p.centredShadow(kicker, y, 'F2', 11, YELLOW);
  y -= 6 * MM;
  p.rect(PAGE_W / 2 - 14 * MM, y, 28 * MM, 0.8 * MM, GOLD);
  y -= 11 * MM;
  titleLines.forEach((line, i) => {
    const size = line.length > 18 ? 30 : 40;
    p.centredShadow(line, y, 'F2', size, i === titleLines.length - 1 ? YELLOW : WHITE);
    y -= 15 * MM;
  });
  for (const line of wrapText(subtitle, 13, PAGE_W - 36 * MM)) {
    p.centredShadow(line, y, 'F3', 13, WHITE);
    y -= 7 * MM;
  }
  // author pill at the bottom
  const pillW = Math.min(PAGE_W - 30 * MM, textWidth(authorLine, 13, true) + 22 * MM);
  p.roundRect((PAGE_W - pillW) / 2, 9 * MM, pillW, 11 * MM, 5.5 * MM, PURPLE);
  p.centred(authorLine, 12.8 * MM, 'F2', 13, WHITE);
  return p.build();
}

function refTextPage(
  imageNames: string[], imgIndex: number, img: JpegImage,
  heading: string, paragraph: string, extraTitle: string,
  extraLines: string[], quote: string, footer: string,
): string {
  const p = new PageBuilder(imageNames);
  p.rect(0, 0, PAGE_W, PAGE_H, CREAM);
  pageChrome(p);
  const margin = 16 * MM;
  const w = PAGE_W - 2 * margin;
  p.centred(heading, PAGE_H - 20 * MM, 'F2', 20, PURPLE);
  p.rect(PAGE_W / 2 - 15 * MM, PAGE_H - 24.5 * MM, 30 * MM, 0.9 * MM, GOLD);
  p.circle(PAGE_W / 2, PAGE_H - 24.05 * MM, 1.6 * MM, PURPLE);
  const lines = wrapText(paragraph, 13, w - 12 * MM);
  const cardH = lines.length * 6.8 * MM + 11 * MM;
  const cardY = PAGE_H - 30 * MM - cardH;
  card(p, margin, cardY, w, cardH);
  centredLines(p, lines, cardY + cardH - 10.5 * MM, 'F1', 13, GREY, 6.8);
  // Row: tall framed picture left, content cards right — the
  // whole image-only panel is a tall portrait, shown complete.
  const rowTop = cardY - 7 * MM;
  const rowH = rowTop - 20 * MM;
  const picW = 94 * MM;
  leftColumnPicture(p, imgIndex, img, margin, rowTop, picW, rowH, 'EKIDDY STORYBOOK', 'One photo, one hero, one unforgettable journey from a small dream to a bright future.');
  const colX = margin + picW + 6 * MM;
  const colW = w - picW - 6 * MM;
  const extraH = rowH * 0.52;
  const extraY = rowTop - extraH;
  card(p, colX, extraY, colW, extraH, '0.965 0.933 0.996');
  // centredLines centres on the page; draw column text manually
  const colText = (text: string, y: number, font: FontKey, size: number, color: string) => {
    const tw = textWidth(text, size, font === 'F2');
    p.text(text, colX + (colW - tw) / 2, y, font, size, color);
  };
  colText(extraTitle, extraY + extraH - 11 * MM, 'F2', 11, PURPLE);
  p.rect(colX + colW / 2 - 10 * MM, extraY + extraH - 15 * MM, 20 * MM, 0.7 * MM, GOLD);
  let ey = extraY + extraH - 24 * MM;
  for (const line of extraLines) {
    for (const wl of wrapText(line, 12, colW - 10 * MM)) { colText(wl, ey, 'F1', 12, GREY); ey -= 6.6 * MM; }
    ey -= 3 * MM;
  }
  const quoteH = rowH - extraH - 6 * MM;
  const quoteY = rowTop - rowH;
  card(p, colX, quoteY, colW, quoteH);
  colText('REMEMBER', quoteY + quoteH - 11 * MM, 'F2', 9.5, GOLD);
  let qy = quoteY + quoteH - 20 * MM;
  for (const wl of wrapText(quote, 12.5, colW - 10 * MM)) { colText(wl, qy, 'F3', 12.5, PURPLE); qy -= 6.8 * MM; }
  p.rect(PAGE_W / 2 - 12 * MM, 16.5 * MM, 24 * MM, 0.7 * MM, GOLD);
  p.centred(footer, 11 * MM, 'F2', 10.5, FOOT);
  return p.build();
}

export function refDedicationPage(
  imageNames: string[], imgIndex: number, img: JpegImage, childName: string,
): string {
  return refTextPage(imageNames, imgIndex, img, 'A SPECIAL DEDICATION',
    `This book is dedicated to ${childName}, whose brave, curious and imaginative heart makes every day an adventure. May you always be kind, bold and full of wonder, and may every dream you hold grow a little closer each day.`,
    'WHAT THIS BOOK TEACHES',
    ['Dream big, study with patience, and never give up.',
     'Kindness and courage can change the world.',
     'Every small step today builds a brighter tomorrow.'],
    '"Every great journey begins with one small dream."',
    'ekiddy.com');
}

export function refAboutPage(
  imageNames: string[], imgIndex: number, img: JpegImage, childName: string,
): string {
  return refTextPage(imageNames, imgIndex, img, 'ABOUT THE AUTHOR',
    `${childName} is the hero of this story, created with ekiddy.com. Every ekiddy storybook is made from a child's own photo, so the hero on every page is the child themselves, growing up page by page into the future they dream of.`,
    'MADE WITH EKIDDY',
    ['A personalised storybook from one photo.',
     'The same face on every page, from child to hero.',
     'A keepsake story to read again and again.'],
    '"You are the hero of your own story."',
    'ekiddy.com');
}

export interface RefStoryExtras {
  badge?: string;      // e.g. "CHAPTER 1 - AGE 8"
  milestone?: string;
  quote?: string;
  footer?: string;
}

export function refStoryPage(
  imageNames: string[], imgIndex: number, img: JpegImage,
  heading: string, paragraph: string, pageNumber: number,
  extras: RefStoryExtras = {},
): string {
  const p = new PageBuilder(imageNames);
  p.rect(0, 0, PAGE_W, PAGE_H, CREAM);
  pageChrome(p);
  const margin = 16 * MM;
  const w = PAGE_W - 2 * margin;
  const lines = wrapText(paragraph, 13, w - 12 * MM);
  const L = refStoryLayout(lines.length);
  // chapter pill banner with gold edge + badge line
  const bannerY = PAGE_H - (L.top + L.bannerH) * MM;
  p.roundRect(margin + 1.2 * MM, bannerY - 1.2 * MM, w, L.bannerH * MM, (L.bannerH / 2) * MM, SHADOW_SOFT);
  p.roundRect(margin, bannerY, w, L.bannerH * MM, (L.bannerH / 2) * MM, GOLD);
  p.roundRect(margin + 0.7 * MM, bannerY + 0.7 * MM, w - 1.4 * MM, (L.bannerH - 1.4) * MM,
    ((L.bannerH - 1.4) / 2) * MM, PURPLE);
  if (extras.badge) {
    p.centred(extras.badge, bannerY + L.bannerH * MM - 5.2 * MM, 'F2', 8.5, YELLOW);
    p.centred(heading.toUpperCase(), bannerY + 3.6 * MM, 'F2', heading.length > 30 ? 13 : 15.5, WHITE);
  } else {
    p.centred(heading.toUpperCase(), bannerY + 5.2 * MM, 'F2', heading.length > 30 ? 13 : 15.5, WHITE);
  }
  // paragraph card
  const cardY = bannerY - 5 * MM - L.cardH * MM;
  card(p, margin, cardY, w, L.cardH * MM);
  centredLines(p, lines, cardY + L.cardH * MM - 10 * MM, 'F1', 13, GREY, 6.8);
  // Row: tall framed picture left (whole panel, face complete),
  // milestone + quote + journey cards right. Fills the page.
  const rowTop = cardY - 5 * MM;
  const rowH = L.pictureH * MM;
  const picW = L.pictureW * MM;
  const picY = rowTop - rowH;
  leftColumnPicture(p, imgIndex, img, margin, rowTop, picW, rowH, extras.badge || 'THE JOURNEY', 'Every page is one brave step closer to the dream. Keep reading, hero.');
  const cx = margin + picW - 8 * MM; const cy = picY + 8 * MM;
  p.circle(cx, cy, 7.4 * MM, WHITE);
  p.circle(cx, cy, 6.6 * MM, GOLD);
  p.text(String(pageNumber), cx - textWidth(String(pageNumber), 13, true) / 2, cy - 1.9 * MM, 'F2', 13, WHITE);
  const colX = margin + picW + 6 * MM;
  const colW = w - picW - 6 * MM;
  const colText = (text: string, y: number, font: FontKey, size: number, color: string) => {
    const tw = textWidth(text, size, font === 'F2');
    p.text(text, colX + (colW - tw) / 2, y, font, size, color);
  };
  const sideCard = (topY: number, h: number, title: string, body: string, italic: boolean, fill = WHITE) => {
    const y = topY - h;
    card(p, colX, y, colW, h, fill);
    colText(title, y + h - 10 * MM, 'F2', 9.5, GOLD);
    p.rect(colX + colW / 2 - 9 * MM, y + h - 13.5 * MM, 18 * MM, 0.7 * MM, GOLD);
    let ty = y + h - 22 * MM;
    for (const wl of wrapText(body, 12.5, colW - 10 * MM)) {
      colText(wl, ty, italic ? 'F3' : 'F1', 12.5, italic ? PURPLE : GREY);
      ty -= 7 * MM;
    }
    for (let i = -1; i <= 1; i++) p.circle(colX + colW / 2 + i * 8 * MM, y + 8 * MM, 1.5 * MM, GOLD);
    return y;
  };
  const mileH = L.milestoneH * MM;
  const quoteH = L.quoteH * MM;
  const journeyH = rowH - mileH - quoteH - 10 * MM;
  let topY = rowTop;
  topY = sideCard(topY, mileH, 'MILESTONE',
    extras.milestone || 'One more brave step on the journey.', false, '0.965 0.933 0.996') - 5 * MM;
  topY = sideCard(topY, quoteH, 'REMEMBER',
    extras.quote || '"Small steps every day make big dreams come true."', true) - 5 * MM;
  sideCard(topY, journeyH, 'THE JOURNEY',
    'Dream, study, train and help others. Every page brings the hero closer to the future.',
    false, '0.965 0.933 0.996');
  // footer branding
  p.centred(extras.footer || 'ekiddy.com', 7.5 * MM, 'F1', 9, FOOT);
  return p.build();
}

export function refBackCoverPage(
  imageNames: string[], imgIndex: number, img: JpegImage,
  headingLines: string[], blurb: string, taglines: string[],
  quote = '"Your story is just beginning."',
): string {
  const p = new PageBuilder(imageNames);
  p.rect(0, 0, PAGE_W, PAGE_H, CREAM);
  pageChrome(p);
  const margin = 16 * MM;
  const w = PAGE_W - 2 * margin;
  let y = PAGE_H - 20 * MM;
  headingLines.forEach((line, i) => {
    p.centred(line, y, 'F2', 22, i === headingLines.length - 1 ? GOLD : PURPLE);
    y -= 11 * MM;
  });
  p.rect(PAGE_W / 2 - 15 * MM, y + 3 * MM, 30 * MM, 0.9 * MM, GOLD);
  const rowTop = y - 6 * MM;
  const rowH = rowTop - 20 * MM;
  const picW = 94 * MM;
  leftColumnPicture(p, imgIndex, img, margin, rowTop, picW, rowH, 'EKIDDY STORYBOOK', 'Create your own personalised storybook from one photo at ekiddy.com.');
  const colX = margin + picW + 6 * MM;
  const colW = w - picW - 6 * MM;
  const colText = (text: string, ty: number, font: FontKey, size: number, color: string) => {
    const tw = textWidth(text, size, font === 'F2');
    p.text(text, colX + (colW - tw) / 2, ty, font, size, color);
  };
  const blurbLines = wrapText(blurb, 13, colW - 10 * MM);
  const cardH = Math.max(blurbLines.length * 6.8 * MM + 14 * MM, rowH * 0.52);
  const cardY = rowTop - cardH;
  card(p, colX, cardY, colW, cardH);
  colText('ABOUT THIS BOOK', cardY + cardH - 10 * MM, 'F2', 10, PURPLE);
  let by = cardY + cardH - 19 * MM;
  for (const line of blurbLines) { colText(line, by, 'F1', 13, GREY); by -= 6.8 * MM; }
  const quoteH = rowH - cardH - 6 * MM;
  const quoteY = rowTop - rowH;
  card(p, colX, quoteY, colW, quoteH, '0.965 0.933 0.996');
  colText('REMEMBER', quoteY + quoteH - 10 * MM, 'F2', 9.5, GOLD);
  let qy = quoteY + quoteH - 19 * MM;
  for (const line of [...taglines, quote]) {
    for (const wl of wrapText(line, 12.5, colW - 10 * MM)) { colText(wl, qy, 'F3', 12.5, PURPLE); qy -= 7 * MM; }
    qy -= 2 * MM;
  }
  p.rect(PAGE_W / 2 - 12 * MM, 16.5 * MM, 24 * MM, 0.7 * MM, GOLD);
  p.centred('ekiddy.com', 11 * MM, 'F2', 11, FOOT);
  return p.build();
}
