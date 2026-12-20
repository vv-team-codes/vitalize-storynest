// Themed hero storybook PDF (backend / code only, 18 Dec 2026).
// US Letter portrait (612 x 792 pt). Story page: full-width 3:2
// action picture on top (never cropped), then narration on the left
// and the emotional close-up on the right. All text is real PDF text.
// Pages: cover, Meet the Hero, 12 story pages, back cover.

import { PageBuilder, assemblePdf, textWidth, wrapText, type JpegImage } from './dreamJobPdf';
import type { ThemeBook } from './heroThemeBook';

export const THEME_PAGE = { w: 612, h: 792 } as const;
const W = THEME_PAGE.w;
const H = THEME_PAGE.h;
const PIC_H = 408; // 612 x 408 = exact 3:2
const M = 34;
const INK = '0.035 0.043 0.07';
const INK2 = '0.07 0.09 0.14';
const GOLD = '0.96 0.76 0.26';
const ACCENT = '0.98 0.84 0.35';
const PAPER = '0.94 0.95 0.97';
const BODY = '0.86 0.88 0.92';
const MUTED = '0.62 0.67 0.76';

type Font = 'F1' | 'F2' | 'F3';
const ctr = (p: PageBuilder, s: string, y: number, font: Font, size: number, color: string) =>
  p.text(s, (W - textWidth(s, size, font === 'F2')) / 2, y, font, size, color);
const frame = (p: PageBuilder, x: number, y: number, w: number, h: number, color: string, t = 2.5) =>
  p.rect(x - t, y - t, w + 2 * t, h + 2 * t, color);

function storyPage(p: PageBuilder, wideIdx: number, wide: JpegImage, closeIdx: number, close: JpegImage,
  o: { chapter: number; heading: string; narration: string; dialogue: string; pageNo: number }) {
  p.rect(0, 0, W, H, INK);
  p.imageCoverCentered(wideIdx, wide, 0, H - PIC_H, W, PIC_H);
  p.rect(0, H - PIC_H - 1.2, W, 2.4, GOLD);
  const top = H - PIC_H - 26;
  // close-up on the right
  const cs = 224; const cx = W - M - cs; const cy = top - cs + 6;
  frame(p, cx, cy, cs, cs, GOLD);
  p.imageCoverCentered(closeIdx, close, cx, cy, cs, cs);
  // text on the left: the largest size (max 12.5 pt) that fits above the footer
  const tw = cx - M - 20;
  let y = top;
  p.text(`CHAPTER ${o.chapter}`, M, y, 'F2', 9, ACCENT);
  y -= 24;
  for (const l of wrapText(o.heading, 18, tw)) { p.text(l, M, y, 'F2', 18, PAPER); y -= 21; }
  y -= 6;
  const fits = (size: number) => {
    const n = wrapText(o.narration, size, tw).length;
    const d = wrapText(o.dialogue, size + 0.6, tw).length;
    return n * size * 1.45 + 10 + d * (size + 0.6) * 1.35 <= y - 40;
  };
  let size = 12.5;
  while (!fits(size) && size > 8.6) size -= 0.25;
  for (const l of wrapText(o.narration, size, tw)) { p.text(l, M, y, 'F1', size, BODY); y -= size * 1.45; }
  y -= 10;
  for (const l of wrapText(o.dialogue, size + 0.6, tw)) { p.text(l, M, y, 'F3', size + 0.6, GOLD); y -= (size + 0.6) * 1.35; }
  ctr(p, String(o.pageNo), 18, 'F2', 9, MUTED);
}

function coverPage(p: PageBuilder, idx: number, img: JpegImage, book: ThemeBook) {
  p.rect(0, 0, W, H, INK);
  const picH = 520;
  p.imageCoverCentered(idx, img, 0, H - picH, W, picH);
  p.rect(0, H - picH - 1.2, W, 2.4, GOLD);
  p.rect(0, H - 24, W, 24, INK);
  ctr(p, 'AN EKIDDY CINEMATIC STORYBOOK', H - 16, 'F2', 7.5, MUTED);
  const titleLines = wrapText(book.title.toUpperCase(), 26, W - 2 * M);
  let y = H - picH - 58;
  for (const l of titleLines) { ctr(p, l, y, 'F2', 26, GOLD); y -= 32; }
  ctr(p, book.story.subtitle, y - 4, 'F3', 13, ACCENT);
  ctr(p, `Starring ${book.childName} as ${book.story.heroTitle.replace(/^the /, 'The ')}`, 34, 'F1', 9, MUTED);
}

function meetPage(p: PageBuilder, photoIdx: number, photo: JpegImage, heroIdx: number, hero: JpegImage, book: ThemeBook) {
  p.rect(0, 0, W, H, INK);
  p.rect(0, H - 120, W, 120, INK2);
  ctr(p, 'MEET THE HERO', H - 52, 'F2', 11, ACCENT);
  ctr(p, book.childName, H - 92, 'F2', 30, GOLD);
  const bs = 250; const top = H - 160 - bs; const lx = M + 4; const rx = W - M - 4 - bs;
  frame(p, lx, top, bs, bs, '0.2 0.24 0.32');
  p.imageCoverCentered(photoIdx, photo, lx, top, bs, bs);
  frame(p, rx, top, bs, bs, GOLD);
  p.imageCoverCentered(heroIdx, hero, rx, top, bs, bs);
  const heroName = book.story.heroTitle.replace(/^the /, 'The ');
  p.text('Everyday kid', lx + (bs - textWidth('Everyday kid', 11, true)) / 2, top - 22, 'F2', 11, PAPER);
  p.text(heroName, rx + (bs - textWidth(heroName, 11, true)) / 2, top - 22, 'F2', 11, GOLD);
  const facts = [
    `Hero name: ${heroName}`,
    `Power: ${book.childName} ${book.story.powerLine}.`,
    `Suit: an original hero suit in ${book.colours}, with a glowing chest light, gloves, boots and a short cape.`,
  ];
  let y = top - 60;
  for (const f of facts) {
    for (const l of wrapText(f, 11, W - 2 * M - 20)) { p.text(l, M + 10, y, 'F1', 11, BODY); y -= 15.5; }
    y -= 6;
  }
  if (book.dedication) {
    y -= 10;
    for (const l of wrapText(book.dedication, 13, W - 2 * M - 60)) { ctr(p, l, y, 'F3', 13, GOLD); y -= 18; }
  }
}

/** Printed on every back page (person's brief, 20 Dec 2026). */
export const CLOSING_QUOTE = 'Every hero starts as a kid with a kind heart.';
const CLOSING_QUOTE_RE = /\s*Every hero starts as a kid with a kind heart\.?/i;

function backPage(p: PageBuilder, idx: number, img: JpegImage, book: ThemeBook) {
  p.rect(0, 0, W, H, INK);
  p.imageCoverCentered(idx, img, 0, H - PIC_H, W, PIC_H);
  p.rect(0, H - PIC_H - 1.2, W, 2.4, GOLD);
  let y = H - PIC_H - 60;
  const blurb = book.story.back.blurb.replace(CLOSING_QUOTE_RE, '').trim();
  for (const l of wrapText(blurb, 13, W - 2 * M - 40)) { ctr(p, l, y, 'F1', 13, BODY); y -= 19; }
  y -= 14;
  for (const l of wrapText(`"${CLOSING_QUOTE}"`, 15, W - 2 * M - 40)) { ctr(p, l, Math.max(y, 150), 'F3', 15, ACCENT); y -= 21; }
  ctr(p, 'THE END', 110, 'F2', 20, GOLD);
  ctr(p, 'EKIDDY', 58, 'F2', 10, GOLD);
  ctr(p, 'Made with love at ekiddy.com', 40, 'F1', 9, MUTED);
}

export interface ThemePdfImages {
  photo: JpegImage;
  cover: JpegImage;
  back: JpegImage;
  pages: Array<{ wide: JpegImage; close: JpegImage }>;
}

export function buildThemeBookPdf(book: ThemeBook, imgs: ThemePdfImages): Blob {
  if (imgs.pages.length !== book.story.pages.length) throw new Error('two pictures per story page are required');
  const images: JpegImage[] = [imgs.cover, imgs.photo, imgs.back, ...imgs.pages.flatMap((p) => [p.wide, p.close])];
  const names = images.map((_, i) => `Im${i + 1}`);
  const contents: string[] = [];
  const page = (draw: (p: PageBuilder) => void) => { const p = new PageBuilder(names); draw(p); contents.push(p.build()); };
  page((p) => coverPage(p, 0, imgs.cover, book));
  page((p) => meetPage(p, 1, imgs.photo, 0, imgs.cover, book));
  book.story.pages.forEach((pg, i) => page((p) => storyPage(p, 3 + 2 * i, imgs.pages[i].wide, 4 + 2 * i, imgs.pages[i].close, {
    chapter: i + 1, heading: pg.heading, narration: pg.narration, dialogue: pg.dialogue, pageNo: i + 3,
  })));
  page((p) => backPage(p, 2, imgs.back, book));
  return assemblePdf(contents, images, names, book.title, THEME_PAGE);
}
