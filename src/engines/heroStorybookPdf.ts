// Cinematic Hero Storybook PDF (backend / code only, 18 Dec 2026).
// Print layout: 10 x 9 inch landscape pages (720 x 648 pt). The 3:2
// picture fills the full width of the top 480 pt with NO cropping
// (the whole frame is printed); a dark "cinema" band below carries
// the chapter, narration and dialogue as real PDF text (never baked
// into the picture, so it is always sharp in print).
// Pages: cover, "Meet the Hero" (photo -> hero), 12 story pages,
// back cover. Works in Node and in the browser (no canvas needed).

import { PageBuilder, assemblePdf, textWidth, wrapText, type JpegImage } from './dreamJobPdf';
import type { HeroBookPlan } from '../data/heroStorybook';

export const HERO_PAGE = { w: 720, h: 648 } as const;
const PIC_H = 480; // 720 x 480 = exact 3:2
const BAND = HERO_PAGE.h - PIC_H;
const M = 36;

const INK = '0.035 0.043 0.07';
const INK2 = '0.07 0.09 0.14';
const GOLD = '0.96 0.76 0.26';
const TEAL = '0.25 0.85 0.82';
const PAPER = '0.93 0.94 0.96';
const MUTED = '0.62 0.67 0.76';

/** Read width/height from a JPEG's SOF marker (no decoding). */
export function jpegFromBytes(bytes: Uint8Array): JpegImage {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('not a JPEG');
  let i = 2;
  while (i < bytes.length) {
    if (bytes[i] !== 0xff) { i++; continue; }
    const marker = bytes[i + 1];
    const len = (bytes[i + 2] << 8) | bytes[i + 3];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      const height = (bytes[i + 5] << 8) | bytes[i + 6];
      const width = (bytes[i + 7] << 8) | bytes[i + 8];
      return { bytes, width, height };
    }
    i += 2 + len;
  }
  throw new Error('JPEG size not found');
}

const f = (n: number) => n.toFixed(2);

/** Centred on THIS page width (PageBuilder.centred assumes A4). */
function ctr(p: PageBuilder, str: string, y: number, font: 'F1' | 'F2' | 'F3', size: number, color: string) {
  p.text(str, (HERO_PAGE.w - textWidth(str, size, font === 'F2')) / 2, y, font, size, color);
}

function pictureTop(p: PageBuilder, idx: number, img: JpegImage) {
  p.rect(0, 0, HERO_PAGE.w, HERO_PAGE.h, INK);
  p.imageCoverCentered(idx, img, 0, BAND, HERO_PAGE.w, PIC_H);
  // thin gold rule between picture and band
  p.rect(0, BAND - 1.2, HERO_PAGE.w, 2.4, GOLD);
}

function line(p: PageBuilder, x1: number, y: number, x2: number, color: string, w = 1) {
  p.ops.push(`${color} RG ${w} w ${f(x1)} ${f(y)} m ${f(x2)} ${f(y)} l S`);
}

function storyBand(p: PageBuilder, opts: { kicker: string; heading: string; narration: string; dialogue: string; pageNo: number }) {
  const maxW = HERO_PAGE.w - 2 * M;
  let y = BAND - 28;
  p.text(opts.kicker.toUpperCase(), M, y, 'F2', 8.5, TEAL);
  const kw = textWidth(opts.kicker.toUpperCase(), 8.5, true);
  line(p, M + kw + 8, y + 3, M + kw + 60, TEAL, 0.8);
  y -= 21;
  p.text(opts.heading, M, y, 'F2', 17, PAPER);
  y -= 19;
  let size = 11.6;
  let lines = wrapText(opts.narration, size, maxW);
  if (lines.length > 4) { size = 10.6; lines = wrapText(opts.narration, size, maxW); }
  for (const l of lines.slice(0, 5)) { p.text(l, M, y, 'F1', size, '0.86 0.88 0.92'); y -= size * 1.38; }
  y -= 3;
  const dl = wrapText(opts.dialogue, 12, maxW - 60);
  for (const l of dl.slice(0, 2)) { p.text(l, M, y, 'F3', 12, GOLD); y -= 15; }
  const pn = String(opts.pageNo);
  p.text(pn, HERO_PAGE.w - M - textWidth(pn, 9), 16, 'F2', 9, MUTED);
}

function coverPage(p: PageBuilder, idx: number, img: JpegImage, plan: HeroBookPlan) {
  pictureTop(p, idx, img);
  const name = plan.childName.toUpperCase();
  let size = 40;
  while (textWidth(name, size, true) > HERO_PAGE.w - 2 * M && size > 22) size -= 2;
  // letterbox-style top strip for the imprint
  p.rect(0, HERO_PAGE.h - 26, HERO_PAGE.w, 26, INK);
  ctr(p, 'AN EKIDDY CINEMATIC STORYBOOK', HERO_PAGE.h - 17, 'F2', 8, MUTED);
  const heroLine = plan.heroTitle.replace(/^the /, 'THE ').toUpperCase();
  ctr(p, name, BAND - 54, 'F2', size, GOLD);
  ctr(p, heroLine, BAND - 54 - 30, 'F2', 18, PAPER);
  ctr(p, plan.subtitle, BAND - 54 - 56, 'F3', 11.5, TEAL);
  ctr(p, 'Starring ' + plan.childName + ' as the hero', 18, 'F1', 8.5, MUTED);
}

function meetPage(p: PageBuilder, photoIdx: number, photo: JpegImage, heroIdx: number, hero: JpegImage, plan: HeroBookPlan) {
  p.rect(0, 0, HERO_PAGE.w, HERO_PAGE.h, INK);
  p.rect(0, HERO_PAGE.h - 110, HERO_PAGE.w, 110, INK2);
  ctr(p, 'MEET THE HERO', HERO_PAGE.h - 48, 'F2', 11, TEAL);
  ctr(p, plan.childName, HERO_PAGE.h - 84, 'F2', 28, GOLD);
  const boxW = 288; const boxH = 288; const top = HERO_PAGE.h - 140 - boxH;
  const lx = M + 24; const rx = HERO_PAGE.w - M - 24 - boxW;
  p.rect(lx - 3, top - 3, boxW + 6, boxH + 6, '0.2 0.24 0.32');
  p.imageCoverCentered(photoIdx, photo, lx, top, boxW, boxH);
  p.rect(rx - 3, top - 3, boxW + 6, boxH + 6, GOLD);
  p.imageCoverCentered(heroIdx, hero, rx, top, boxW, boxH);
  const capY = top - 22;
  const c1 = 'Everyday kid'; const c2 = plan.heroTitle.replace(/^the /, 'The ');
  p.text(c1, lx + (boxW - textWidth(c1, 11, true)) / 2, capY, 'F2', 11, PAPER);
  p.text(c2, rx + (boxW - textWidth(c2, 11, true)) / 2, capY, 'F2', 11, GOLD);
  // arrow between the two pictures
  const ay = top + boxH / 2; const ax1 = lx + boxW + 14; const ax2 = rx - 14;
  p.ops.push(`${GOLD} RG 2.4 w ${f(ax1)} ${f(ay)} m ${f(ax2 - 6)} ${f(ay)} l S`);
  p.ops.push(`${GOLD} rg ${f(ax2)} ${f(ay)} m ${f(ax2 - 12)} ${f(ay + 7)} l ${f(ax2 - 12)} ${f(ay - 7)} l h f`);
  const facts = [
    `Hero name: ${c2}`,
    `Power: ${plan.childName} ${plan.power}.`,
    'Team: the Skyguard Squad, with Bolt the rescue robot and Comet the rescue dog.',
  ];
  let y = capY - 34;
  for (const fact of facts) {
    for (const l of wrapText(fact, 11, HERO_PAGE.w - 2 * M - 48)) { p.text(l, M + 24, y, 'F1', 11, '0.86 0.88 0.92'); y -= 15; }
    y -= 4;
  }
}

function backPage(p: PageBuilder, idx: number, img: JpegImage, plan: HeroBookPlan) {
  pictureTop(p, idx, img);
  const maxW = HERO_PAGE.w - 2 * M - 40;
  let y = BAND - 34;
  for (const l of wrapText(plan.back.blurb, 12, maxW)) { ctr(p, l, y, 'F1', 12, '0.86 0.88 0.92'); y -= 17; }
  ctr(p, 'THE END', 52, 'F2', 16, GOLD);
  ctr(p, 'Made with love at ekiddy.com', 22, 'F1', 8.5, MUTED);
}

export interface HeroPdfImages {
  photo: JpegImage;
  cover: JpegImage;
  back: JpegImage;
  /** Story pictures in page order. */
  pages: JpegImage[];
}

/** Build the print PDF. Returns the PDF Blob (call .arrayBuffer() in Node). */
export function buildHeroStorybookPdf(plan: HeroBookPlan, imgs: HeroPdfImages): Blob {
  if (imgs.pages.length !== plan.pages.length) throw new Error('one picture per story page is required');
  const images: JpegImage[] = [imgs.cover, imgs.photo, imgs.back, ...imgs.pages];
  const names = images.map((_, i) => `Im${i + 1}`);
  const contents: string[] = [];

  const cover = new PageBuilder(names); coverPage(cover, 0, imgs.cover, plan); contents.push(cover.build());
  const meet = new PageBuilder(names); meetPage(meet, 1, imgs.photo, 0, imgs.cover, plan); contents.push(meet.build());
  plan.pages.forEach((page, i) => {
    const pb = new PageBuilder(names);
    pictureTop(pb, 3 + i, imgs.pages[i]);
    const act = page.act === 'origin' ? 'Part One - The Origin' : page.act === 'mission' ? 'Part Two - The Mission' : 'Epilogue';
    storyBand(pb, { kicker: `Chapter ${page.number}  |  ${act}`, heading: page.heading, narration: page.narration, dialogue: page.dialogue, pageNo: page.number + 2 });
    contents.push(pb.build());
  });
  const back = new PageBuilder(names); backPage(back, 2, imgs.back, plan); contents.push(back.build());

  return assemblePdf(contents, images, names, plan.title, HERO_PAGE);
}
