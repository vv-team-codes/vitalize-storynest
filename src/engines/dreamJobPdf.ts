// Storybook A4 PDF builder (client-side, no dependencies).
// Approved 14-page format, 16 Dec 2026 (see below).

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

// ---- Approved 14-page storybook format (user, 16 Dec 2026) ----
// Cover (full illustration, title on the sky, NO box over the face),
// dedication, 10 story pages (purple chapter banner, short paragraph,
// large illustration filling the page), About the Author, back cover
// (illustration on top, text on a cream panel below, NO box over the
// character). Cover/back/dedication/about reuse story illustrations,
// so a book still generates only its 10 story pictures.

export interface BookPageText {
  kicker: string;
  heading: string;
  paragraph: string;
}

export function coverPage(
  imageNames: string[], imgIndex: number, img: JpegImage,
  kicker: string, titleLines: string[], subtitle: string, authorLine: string,
): string {
  const p = new PageBuilder(imageNames);
  p.imageCoverTop(imgIndex, img, 0, 0, PAGE_W, PAGE_H);
  let y = PAGE_H - 24 * MM;
  p.centredShadow(kicker, y, 'F2', 11, YELLOW);
  y -= 15 * MM;
  titleLines.forEach((line, i) => {
    const size = line.length > 18 ? 30 : 38;
    p.centredShadow(line, y, 'F2', size, i === titleLines.length - 1 ? YELLOW : WHITE);
    y -= 15 * MM;
  });
  for (const line of wrapText(subtitle, 13, PAGE_W - 50 * MM)) {
    p.centredShadow(line, y, 'F3', 13, WHITE);
    y -= 7 * MM;
  }
  p.centredShadow(authorLine, 16 * MM, 'F2', 12, WHITE);
  return p.build();
}

export function dedicationPage(
  imageNames: string[], imgIndex: number, img: JpegImage,
  name: string, lines: string[],
): string {
  const p = new PageBuilder(imageNames);
  p.rect(0, 0, PAGE_W, PAGE_H, CREAM);
  const margin = 16 * MM;
  p.roundRect(margin, PAGE_H - 34 * MM, PAGE_W - 2 * margin, 20 * MM, 5 * MM, PURPLE);
  p.centred('Dedication', PAGE_H - 27 * MM, 'F2', 22, WHITE);
  const boxY = PAGE_H - 168 * MM;
  p.imageCoverTop(imgIndex, img, margin, boxY, PAGE_W - 2 * margin, 126 * MM);
  let y = boxY - 16 * MM;
  for (const para of lines) {
    for (const line of wrapText(para, 13.5, PAGE_W - 44 * MM)) {
      p.centred(line, y, 'F3', 13.5, GREY);
      y -= 8 * MM;
    }
    y -= 5 * MM;
  }
  p.rect(PAGE_W / 2 - 15 * MM, Math.max(y, 30 * MM), 30 * MM, 0.8 * MM, GOLD);
  p.centred(`For ${name}`, 18 * MM, 'F2', 11, PURPLE);
  return p.build();
}

export function storyPage(
  imageNames: string[], imgIndex: number, img: JpegImage,
  page: BookPageText, footer: string,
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
  p.imageCoverTop(imgIndex, img, margin, imgBottom, PAGE_W - 2 * margin, imgTop - imgBottom);
  p.centred(footer, 12 * MM, 'F1', 9, FOOT);
  return p.build();
}

export function aboutPage(
  imageNames: string[], imgIndex: number, img: JpegImage,
  name: string, lines: string[],
): string {
  const p = new PageBuilder(imageNames);
  p.rect(0, 0, PAGE_W, PAGE_H, CREAM);
  const margin = 16 * MM;
  p.roundRect(margin, PAGE_H - 34 * MM, PAGE_W - 2 * margin, 20 * MM, 5 * MM, PURPLE);
  p.centred('About the Author', PAGE_H - 27 * MM, 'F2', 22, WHITE);
  const boxY = PAGE_H - 166 * MM;
  p.imageCoverTop(imgIndex, img, margin, boxY, PAGE_W - 2 * margin, 124 * MM);
  let y = boxY - 15 * MM;
  p.centred(name, y, 'F2', 17, PURPLE);
  y -= 11 * MM;
  for (const para of lines) {
    for (const line of wrapText(para, 12.5, PAGE_W - 40 * MM)) {
      p.centred(line, y, 'F1', 12.5, GREY);
      y -= 7.2 * MM;
    }
    y -= 4 * MM;
  }
  p.centred('Made with ekiddy Story Book Generation', 16 * MM, 'F3', 10, FOOT);
  return p.build();
}

export function backCoverPage(
  imageNames: string[], imgIndex: number, img: JpegImage,
  headingLines: string[], blurb: string, taglines: string[],
): string {
  const p = new PageBuilder(imageNames);
  const panelH = PAGE_H * 0.46;
  p.rect(0, 0, PAGE_W, PAGE_H, CREAM);
  // Illustration full at the top; text on the cream panel below.
  // No box over the character (user correction, 16 Dec 2026).
  p.imageCoverTop(imgIndex, img, 0, panelH, PAGE_W, PAGE_H - panelH);
  let y = panelH - 16 * MM;
  headingLines.forEach((line, i) => {
    p.centred(line, y, 'F2', 21, i === headingLines.length - 1 ? GOLD : PURPLE);
    y -= 10 * MM;
  });
  y -= 3 * MM;
  for (const line of wrapText(blurb, 12, PAGE_W - 40 * MM)) {
    p.centred(line, y, 'F1', 12, GREY);
    y -= 6.8 * MM;
  }
  y -= 5 * MM;
  for (const line of taglines) {
    p.centred(line, y, 'F3', 12, PURPLE);
    y -= 7 * MM;
  }
  p.centred('ekiddy.com', 14 * MM, 'F2', 10, FOOT);
  return p.build();
}

export async function buildDreamJobPdf(
  job: DreamJob,
  name: string,
  gender: DreamGender,
  stageImages: string[],
): Promise<Blob> {
  if (stageImages.length !== DREAM_STAGES.length) {
    throw new Error(`A dream job book needs ${DREAM_STAGES.length} stage pictures.`);
  }
  const images: JpegImage[] = [];
  for (const src of stageImages) images.push(await toJpeg(src));
  const imageNames = images.map((_, i) => `Im${i + 1}`);
  const child = name.trim() || 'Little Dreamer';
  const dreamIdx = DREAM_STAGES.length - 2; // Dream Come True picture
  const pages: string[] = [
    coverPage(
      imageNames, dreamIdx, images[dreamIdx],
      'A  P E R S O N A L I S E D   D R E A M   S T O R Y B O O K',
      ['LITTLE DREAMER', `TO ${job.title.toUpperCase()}`],
      dreamBookSubtitle(job),
      `A storybook starring ${child}`,
    ),
    dedicationPage(imageNames, 0, images[0], child, [
      `For ${child}, who dares to dream big.`,
      'May every small step you take today lead you to the wonderful future you imagine.',
    ]),
    ...DREAM_STAGES.map((stage, i) =>
      storyPage(
        imageNames, i, images[i],
        {
          kicker: `CHAPTER ${i + 1}  -  ${stage.stage.toUpperCase()}  -  AGE ${stage.age}`,
          heading: stage.heading,
          paragraph: dreamStoryParagraph(job, i, name, gender),
        },
        `${dreamBookTitle(job)}  -  Page ${i + 1} of ${DREAM_STAGES.length}`,
      ),
    ),
    aboutPage(imageNames, 0, images[0], child, [
      `${child} is the hero of this story, growing from a little dreamer in Grade 3 to a ${job.title}.`,
      dreamClosingLine(job),
    ]),
    backCoverPage(
      imageNames, images.length - 1, images[images.length - 1],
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
