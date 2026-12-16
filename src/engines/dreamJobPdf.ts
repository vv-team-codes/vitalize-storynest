// Little Dreamer A4 PDF builder (client-side, no dependencies).
// Layout copied exactly from the approved storybook PDFs
// (~/workspace/little-dreamer-storybooks/build_pdfs.py):
//  - Cover: navy page, photo across the top 55%, gold kicker,
//    white Helvetica-Bold title, subtitle, gold line.
//  - Story pages: light page, gold "PAGE n • STAGE • AGE" kicker
//    top-left, navy Helvetica-Bold heading, centred photo, centred
//    Helvetica story paragraph below, small footer.
//  - Closing: full navy, gold line, slogan, italic line.
// Fonts are the PDF built-ins Helvetica / Helvetica-Bold /
// Helvetica-Oblique, exactly as the reference PDFs.

import {
  DREAM_STAGES,
  dreamBookSubtitle,
  dreamBookTitle,
  dreamClosingLine,
  dreamSlogan,
  dreamStoryParagraph,
  type DreamGender,
  type DreamJob,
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

export interface JpegImage {
  bytes: Uint8Array;
  width: number;
  height: number;
}

export async function toJpeg(dataUrl: string): Promise<JpegImage> {
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('image load failed'));
    img.src = dataUrl;
  });
  const maxSide = 1100;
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
  const jpegUrl = canvas.toDataURL('image/jpeg', 0.88);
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

  build(): string {
    return this.ops.join('\n');
  }
}

export async function buildDreamJobPdf(
  job: DreamJob,
  name: string,
  gender: DreamGender,
  stageImages: string[],
): Promise<Blob> {
  if (stageImages.length !== 9) throw new Error('A dream job book needs 9 stage pictures.');
  const images: JpegImage[] = [];
  for (const src of stageImages) images.push(await toJpeg(src));
  const imageNames = images.map((_, i) => `Im${i + 1}`);

  const pages: string[] = [];

  // Cover — final stage picture on top, navy below.
  {
    const p = new PageBuilder(imageNames);
    p.rect(0, 0, PAGE_W, PAGE_H, NAVY);
    const boxH = PAGE_H * 0.55;
    p.imageCoverTop(8, images[8], 0, PAGE_H - boxH, PAGE_W, boxH);
    let y = PAGE_H - boxH - 18 * MM;
    p.centred('A  P E R S O N A L I S E D   D R E A M   S T O R Y B O O K', y, 'F2', 10, GOLD);
    y -= 16 * MM;
    const titleLines = ['Little Dreamer to', job.title];
    for (const line of titleLines) {
      p.centred(line, y, 'F2', 30, '1 1 1');
      y -= 13 * MM;
    }
    y -= 2 * MM;
    p.centred(dreamBookSubtitle(job), y, 'F1', 12, SUB);
    p.rect(PAGE_W / 2 - 15 * MM, y - 9 * MM, 30 * MM, 0.8 * MM, GOLD);
    pages.push(p.build());
  }

  // Nine story pages.
  for (let i = 0; i < 9; i++) {
    const stage = DREAM_STAGES[i];
    const p = new PageBuilder(imageNames);
    p.rect(0, 0, PAGE_W, PAGE_H, LIGHT);
    const margin = 16 * MM;
    const kickerStage = i === 8 ? job.title.toUpperCase() : stage.stage.toUpperCase();
    p.text(`PAGE ${i + 1}  -  ${kickerStage}  -  AGE ${stage.age}`, margin, PAGE_H - 18 * MM, 'F2', 10, GOLD);
    p.text(stage.heading, margin, PAGE_H - 28 * MM, 'F2', 24, NAVY);
    const top = PAGE_H - 36 * MM;
    const boxW = PAGE_W - 2 * margin;
    const img = images[i];
    const story = dreamStoryParagraph(job, i, name, gender);
    // Fill the page (user report 15 Dec 2026: mostly-blank pages):
    // tall photo, then story text auto-sized/spaced to end just
    // above the footer instead of stopping mid-page.
    let dw = 0;
    let dh = 0;
    let size = 12;
    let lines: string[] = [];
    let lineH = 5.8 * MM;
    for (const tryBoxH of [172, 164, 156, 148]) {
      const scale = Math.min(boxW / img.width, (tryBoxH * MM) / img.height);
      const tryDw = img.width * scale;
      const tryDh = img.height * scale;
      const avail = top - tryDh - 12 * MM - 26 * MM;
      let fitted = false;
      for (const trySize of [14, 13.5, 13, 12.5, 12]) {
        const tryLines = wrapText(story, trySize, boxW);
        const tryLineH = trySize * 1.6;
        if (tryLines.length * tryLineH <= avail) {
          dw = tryDw; dh = tryDh; size = trySize; lines = tryLines;
          const extra = avail - tryLines.length * tryLineH;
          lineH = tryLineH + Math.min(extra / Math.max(tryLines.length, 1), tryLineH * 0.45);
          fitted = true;
          break;
        }
      }
      if (fitted) break;
      dw = tryDw; dh = tryDh;
    }
    if (!lines.length) lines = wrapText(story, size, boxW);
    p.image(i, (PAGE_W - dw) / 2, top - dh, dw, dh);
    let y = top - dh - 12 * MM;
    for (const line of lines) {
      p.centred(line, y, 'F1', size, GREY);
      y -= lineH;
    }
    p.centred(`${dreamBookTitle(job)}  -  Page ${i + 1} of 9`, 14 * MM, 'F1', 9, FOOT);
    pages.push(p.build());
  }

  // Closing page.
  {
    const p = new PageBuilder(imageNames);
    p.rect(0, 0, PAGE_W, PAGE_H, NAVY);
    p.rect(PAGE_W / 2 - 15 * MM, PAGE_H / 2 + 32 * MM, 30 * MM, 0.8 * MM, GOLD);
    let y = PAGE_H / 2 + 18 * MM;
    for (const line of dreamSlogan(job).split('\n')) {
      p.centred(line, y, 'F2', 24, '1 1 1');
      y -= 12 * MM;
    }
    p.centred(
      dreamClosingLine(job),
      y - 8 * MM,
      'F3',
      12,
      SUB,
    );
    pages.push(p.build());
  }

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
