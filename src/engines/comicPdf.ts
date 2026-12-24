// Comic-design PDF pages (user reference 18 Dec 2026 17:04 IST
// Sky Guardian comic; bubble/text style corrected 17:12 IST
// after user said we had not looked at the reference properly).
// Reference text design, matched closely:
// - angled parallelogram saturated-yellow chapter banner top-left
// - saturated-yellow narration box, black border, bold lettering
// - SMALL irregular oval speech bubble (max ~24% page width),
//   short tail toward the speaker, bold comic-style lettering,
//   placed top-right away from the face
// - angled white PAGE tag bottom-right, thick black panel border
// - inset sub-panel with diagonal cut on some pages
// - metallic layered cover title, angled THE END yellow tag
// All text native PDF — never baked into the generated image.
import {
  PageBuilder, textWidth, wrapText, WHITE,
  type JpegImage,
} from './dreamJobPdf';
import { COMIC_PAGE, comicBanner, comicDialogue, comicNarration } from '../data/comicDesign';

const BLACK = '0.04 0.04 0.06';
const INK = '0.05 0.05 0.08';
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
const BUBBLE_POS: [number, number][] = [[W - 122, H - 96], [W - 152, H - 80], [W - 104, H - 120]]; // portrait page
let STYLE: ComicStyle = comicStyle('default');


function esc(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, (c) => (c === '—' || c === '–' || c === '•' ? '-' : ''));
}

/** Bold italic-skewed comic lettering (closest available face:
 * Helvetica-Bold sheared like reference comic type). */
function comicText(p: PageBuilder, str: string, x: number, y: number, size: number, color: string, skew = 0.16) {
  p.ops.push(`BT /F2 ${size} Tf ${color} rg 1 0 ${skew} 1 ${f(x)} ${f(y)} Tm (${esc(str)}) Tj ET`);
}

function poly(p: PageBuilder, pts: [number, number][], fill: string, strokeW = 0) {
  const path = pts.map(([x, y], i) => `${f(x)} ${f(y)} ${i ? 'l' : 'm'}`).join(' ') + ' h';
  p.ops.push(strokeW
    ? `${fill} rg ${BLACK} RG ${strokeW} w ${path} B`
    : `${fill} rg ${path} f`);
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

/** Angled white PAGE tag, bottom-right (reference). */
function pageTag(p: PageBuilder, pageNumber: number) {
  const label = `PAGE ${pageNumber}`;
  const w = textWidth(label, 12, true) + 30; const h = 24; const s = 10;
  const x = W - w - 6; const y = 6;
  poly(p, [[x + s, y], [x + w, y], [x + w - s, y + h], [x, y + h]], WHITE, 2.2);
  comicText(p, label, x + 15, y + 8, 12, INK);
}

/** Angled parallelogram yellow banner (reference chapter head). */
function banner(p: PageBuilder, text: string, x = 14, topY = H - 14, size = 17) {
  const s = 11;
  const w = Math.min(W - x - 14, textWidth(text, size, true) + 34);
  const h = size + 13; const col = STYLE.palette.banner;
  if (STYLE.bannerShape === 1) { // rounded banner
    p.roundRect(x - 1.5, topY - h - 1.5, w + 3, h + 3, 9, BLACK);
    p.roundRect(x, topY - h, w, h, 8, col);
  } else if (STYLE.bannerShape === 2) { // ribbon with notch
    poly(p, [[x, topY - h], [x + w, topY - h], [x + w - 13, topY - h / 2], [x + w, topY], [x, topY]], col, 2.4);
  } else { // angled parallelogram (reference)
    poly(p, [[x + s, topY - h], [x + w, topY - h], [x + w - s, topY], [x, topY]], col, 2.4);
  }
  comicText(p, text, x + 14, topY - h + 9, size, WHITE);
  return topY - h;
}

/** Saturated-yellow narration box, black border, bold text. */
function narrationBox(p: PageBuilder, text: string, x: number, topY: number, boxW = 208) {
  const lines = wrapText(text, 10.5, boxW - 36);
  const h = lines.length * 14.5 + 16;
  const ncol = STYLE.palette.narration;
  if (STYLE.narrationStyle === 1) {
    p.roundRect(x - 1.5, topY - h - 1.5, boxW + 3, h + 3, 10, BLACK);
    p.roundRect(x, topY - h, boxW, h, 9, ncol);
  } else {
    p.ops.push(`${ncol} rg ${BLACK} RG 2.2 w ${f(x)} ${f(topY - h)} ${f(boxW)} ${f(h)} re B`);
    if (STYLE.narrationStyle === 2) p.rect(x, topY - h, 7, h, STYLE.palette.accent);
  }
  let y = topY - 19;
  for (const line of lines) { comicText(p, line, x + 11, y, 10.5, INK, 0.05); y -= 14.5; }
  return topY - h;
}

/** SMALL irregular-oval speech bubble, short tail, bold text.
 * Max width 24% of page (reference), never covering the face. */
function speechBubble(p: PageBuilder, text: string, cx?: number, cy?: number, kind: 'dialogue' | 'shout' | 'thought' = 'dialogue') {
  if (cx === undefined || cy === undefined) { [cx, cy] = BUBBLE_POS[STYLE.bubblePos]; }
  const rx = Math.min(W * 0.12, 96);
  const lines = wrapText(text, 11.5, rx * 1.28);
  const ry = Math.min(56, Math.max(34, lines.length * 15 + 20));
  // Short tail toward lower-left speaker side.
  poly(p, [[cx - rx * 0.45, cy - ry * 0.82], [cx - rx - 16, cy - ry - 14], [cx - rx * 0.05, cy - ry * 0.98]], WHITE, 2);
  if (STYLE.bubbleShape === 2) { // rounded-rect bubble
    p.roundRect(cx - rx - 2, cy - ry - 2, rx * 2 + 4, ry * 2 + 4, 18, BLACK);
    p.roundRect(cx - rx, cy - ry, rx * 2, ry * 2, 16, WHITE);
    p.ops.push(`${WHITE} rg ${f(cx - rx * 0.5)} ${f(cy - ry - 2)} ${f(rx * 0.5)} 7 re f`);
    let yy = cy + (lines.length - 1) * 7.5 - 4;
    for (const line of lines) { comicText(p, line, cx - textWidth(line, 11.5, true) / 2, yy, 11.5, INK, 0.06); yy -= 15; }
    return;
  }
  if (kind === 'shout') { // jagged shouting bubble (master prompt)
    const spikes = 14; const pts: [number, number][] = [];
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2; const m = i % 2 ? 0.82 : 1.08;
      pts.push([cx + Math.cos(a) * rx * m, cy + Math.sin(a) * ry * m]);
    }
    p.ops.push(`${WHITE} rg ${BLACK} RG 2.6 w ` + pts.map(([x, y], i) => `${f(x)} ${f(y)} ${i ? 'l' : 'm'}`).join(' ') + ' h B');
    let yy = cy + (lines.length - 1) * 7.5 - 4;
    for (const line of lines) { comicText(p, line, cx - textWidth(line, 11.5, true) / 2, yy, 11.5, INK, 0.06); yy -= 15; }
    return;
  }
  if (kind === 'thought') { // cloud thought bubble + small circles tail
    const bumps = 10; const pts: [number, number][] = [];
    for (let i = 0; i < bumps * 2; i++) {
      const a = (i / (bumps * 2)) * Math.PI * 2; const m = i % 2 ? 0.9 : 1.05;
      pts.push([cx + Math.cos(a) * rx * m, cy + Math.sin(a) * ry * m]);
    }
    p.ops.push(`${WHITE} rg ${BLACK} RG 2.2 w ` + pts.map(([x, y], i) => `${f(x)} ${f(y)} ${i ? 'l' : 'm'}`).join(' ') + ' h B');
    for (const [ox, oy, r] of [[-rx - 18, -ry - 12, 9], [-rx - 34, -ry - 26, 6]] as [number, number, number][]) {
      p.ops.push(`${WHITE} rg ${BLACK} RG 2 w ${f(cx + ox - r)} ${f(cy + oy)} m ${f(cx + ox - r)} ${f(cy + oy + r * 0.55)} ${f(cx + ox - r * 0.55)} ${f(cy + oy + r)} ${f(cx + ox)} ${f(cy + oy + r)} c ${f(cx + ox + r * 0.55)} ${f(cy + oy + r)} ${f(cx + ox + r)} ${f(cy + oy + r * 0.55)} ${f(cx + ox + r)} ${f(cy + oy)} c ${f(cx + ox + r)} ${f(cy + oy - r * 0.55)} ${f(cx + ox + r * 0.55)} ${f(cy + oy - r)} ${f(cx + ox)} ${f(cy + oy - r)} c ${f(cx + ox - r * 0.55)} ${f(cy + oy - r)} ${f(cx + ox - r)} ${f(cy + oy - r * 0.55)} ${f(cx + ox - r)} ${f(cy + oy)} c h B`);
    }
    let yy = cy + (lines.length - 1) * 7.5 - 4;
    for (const line of lines) { comicText(p, line, cx - textWidth(line, 11.5, true) / 2, yy, 11.5, INK, 0.06); yy -= 15; }
    return;
  }
  // Irregular oval: radius modulated around the ellipse.
  const mods = STYLE.bubbleShape === 1
    ? [1, 0.94, 1.04, 0.94, 1.03, 0.95, 1.04, 0.94, 1.03, 0.95, 1.04, 0.94] // cloud bumps
    : [1, 0.97, 1.02, 0.96, 1.01, 0.98, 1.03, 0.97, 1, 0.98, 1.02, 0.96]; // irregular oval
  const pts: [number, number][] = mods.map((m, i) => {
    const a = (i / mods.length) * Math.PI * 2;
    return [cx + Math.cos(a) * rx * m, cy + Math.sin(a) * ry * m];
  });
  // Smooth closed curve through points (Catmull-Rom -> bezier).
  let d = `${f(pts[0][0])} ${f(pts[0][1])} m `;
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[(i - 1 + pts.length) % pts.length]; const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length]; const p3 = pts[(i + 2) % pts.length];
    d += `${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ` +
      `${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ` +
      `${f(p2[0])} ${f(p2[1])} c `;
  }
  p.ops.push(`${WHITE} rg ${BLACK} RG 2.4 w ${d}h B`);
  // Cover tail join line inside bubble.
  p.ops.push(`${WHITE} rg ${f(cx - rx * 0.5)} ${f(cy - ry * 0.86)} ${f(rx * 0.5)} 7 re f`);
  let y = cy + (lines.length - 1) * 7.5 - 4;
  for (const line of lines) {
    comicText(p, line, cx - textWidth(line, 11.5, true) / 2, y, 11.5, INK, 0.06);
    y -= 15;
  }
}

/** Metallic layered cover title (reference SKY GUARDIAN). */
function metallicTitle(p: PageBuilder, lines: string[], x = 17, topY = H - 78, maxW = 280) {
  let y = topY;
  for (const line of lines.slice(0, 3)) {
    const size = Math.min(line.length > 10 ? 40 : 50, maxW / Math.max(1, textWidth(line, 50, true)) * 50);
    comicText(p, line, x + 5, y - 4, size, '0.02 0.05 0.25', 0.2);
    comicText(p, line, x + 2, y - 1.5, size, '0.05 0.35 0.85', 0.2);
    comicText(p, line, x, y, size, '0.45 0.8 1', 0.2);
    comicText(p, line, x, y + 1.6, size, WHITE, 0.2);
    y -= size + 8;
  }
  return y;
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

/** Photo contained in a bordered comic panel — never full page
 * (user 18 Dec 2026 19:31 IST). */
function photoPanel(p: PageBuilder, names: string[], idx: number, img: JpegImage,
  x: number, y: number, w: number, h: number, zoom = 1) {
  p.ops.push(`${WHITE} rg ${BLACK} RG 4 w ${f(x)} ${f(y)} ${f(w)} ${f(h)} re B`);
  imageFaceSafe(p, names, idx, img, x + 3, y + 3, w - 6, h - 6, 0.14, zoom);
  p.ops.push(`${BLACK} RG 4 w ${f(x)} ${f(y)} ${f(w)} ${f(h)} re S`);
  p.ops.push(`${WHITE} RG 1.2 w ${f(x + 5)} ${f(y + 5)} ${f(w - 10)} ${f(h - 10)} re S`);
}
/** Comic page image contained whole - never cropped, faces and
 * speech bubbles fully visible (23 Dec 2026 reference). */
export function comicImageBox(img: JpegImage, boxX: number, boxY: number, boxW: number, boxH: number) {
  const scale = Math.min(boxW / img.width, boxH / img.height);
  const w = img.width * scale; const h = img.height * scale;
  return { x: boxX + (boxW - w) / 2, y: boxY + (boxH - h) / 2, w, h };
}
function comicImageContain(p: PageBuilder, names: string[], idx: number, img: JpegImage,
  boxX: number, boxY: number, boxW: number, boxH: number) {
  const b = comicImageBox(img, boxX, boxY, boxW, boxH);
  p.ops.push(`${WHITE} rg ${BLACK} RG 4 w ${f(b.x)} ${f(b.y)} ${f(b.w)} ${f(b.h)} re B`);
  p.ops.push(`q ${f(b.w)} 0 0 ${f(b.h)} ${f(b.x)} ${f(b.y)} cm /${names[idx]} Do Q`);
  p.ops.push(`${BLACK} RG 4 w ${f(b.x)} ${f(b.y)} ${f(b.w)} ${f(b.h)} re S`);
  return b;
}
/** Chapter page geometry: narration strip + page tag zone.
 * Image box bottom = strip.top, tag top = 30 < strip.bottom,
 * so image, narration and tag never overlap. */
export function chapterNarrationStrip() {
  const bottom = 36; const height = 78;
  return { bottom, height, top: bottom + height };
}
export const PAGE_TAG_TOP = 30;
function pageBg(p: PageBuilder) {
  p.rect(0, 0, W, H, '1 1 1');
}

/** One landscape comic page: panels with gutters/borders like
 * the reference sheets. No top header/kicker text on any page,
 * title never over the photo, photo never fills the page
 * (user 18 Dec 2026 19:31 IST). */
export function comicPage(
  imageNames: string[], imgIndex: number, img: JpegImage,
  input: ComicPageInput, pageNumber: number,
): string {
  STYLE = comicStyle(input.seed || `${input.kind}-${input.title}-${pageNumber}`);
  const p = new PageBuilder(imageNames);
  pageBg(p);
  const M = 28; // portrait margins, reference-like
  if (input.kind === 'cover') {
    // Portrait cover: title block top, large photo panel below.
    const titleH = 238;
    p.ops.push(`0.05 0.09 0.28 rg ${BLACK} RG 3 w ${M} ${f(H - M - titleH)} ${f(W - 2 * M)} ${titleH} re B`);
    p.rect(M, H - M - 12, W - 2 * M, 12, STYLE.palette.accent);
    const below = metallicTitle(p, wrapText(input.title.toUpperCase(), 46, W - 2 * M - 40), M + 20, H - M - 72, W - 2 * M - 40);
    comicText(p, 'THE STORY BEGINS', M + 22, below + 10, 15, '1 0.86 0.04');
    narrationBox(p, comicNarration(input.paragraph, 26), M + 18, H - M - titleH + 78, W - 2 * M - 36);
    photoPanel(p, imageNames, imgIndex, img, M, M + 34, W - 2 * M, H - 2 * M - titleH - 46);
    speechBubble(p, comicDialogue(input.emotion), W - M - 108, M + 118);
  } else if (input.kind === 'back') {
    photoPanel(p, imageNames, imgIndex, img, M, 330, W - 2 * M, H - M - 330);
    const tw = W - 2 * M;
    p.ops.push(`${STYLE.palette.narration} rg ${BLACK} RG 3 w ${M} ${M + 30} ${f(tw)} 282 re B`);
    narrationBox(p, comicNarration(input.paragraph, 30), M + 16, 312, tw - 32);
    speechBubble(p, input.dialogue || comicDialogue(undefined, 'back'), W / 2, 196);
    const w = 170; const h = 52; const s2 = 14; const x = (W - w) / 2; const y = M + 44;
    poly(p, [[x + s2, y], [x + w, y], [x + w - s2, y + h], [x, y + h]], STYLE.palette.banner, 2.6);
    comicText(p, 'THE END', x + 34, y + 30, 23, WHITE);
    comicText(p, '(For Now...)', x + 48, y + 10, 11, WHITE);
  } else if (input.kind === 'text') {
    const tw = W - 2 * M;
    p.ops.push(`${STYLE.palette.narration} rg ${BLACK} RG 3 w ${M} ${f(H - M - 300)} ${f(tw)} 300 re B`);
    banner(p, input.title.toUpperCase(), M + 16, H - M - 16, 16);
    const lines = wrapText(input.paragraph, 13, tw - 48);
    let y = H - M - 92;
    for (const line of lines) { comicText(p, line, M + 24, y, 13, INK, 0.05); y -= 19; }
    p.rect(M + 24, y - 16, tw - 48, 5, STYLE.palette.accent);
    const quote = wrapText('"Dream big, work hard, be kind, and never give up."', 13.5, tw - 64);
    let qy = y - 46;
    for (const line of quote) { comicText(p, line, M + 24, qy, 13.5, INK, 0.08); qy -= 20; }
    photoPanel(p, imageNames, imgIndex, img, M, M + 34, tw, H - 2 * M - 300 - 46);
    speechBubble(p, comicDialogue(input.emotion), W - M - 108, M + 118);
  } else {
    // Chapter: portrait page, comic image LARGE (reference).
    // Dark chapter banner bar, image contained whole below it,
    // no duplicated narration footer (narration is inside the
    // comic page), only the page tag.
    const head = input.chapterNumber
      ? comicBanner(input.chapterNumber, input.title)
      : input.title.toUpperCase();
    p.ops.push(`${STYLE.palette.banner} rg ${BLACK} RG 2.4 w ${M} ${f(H - M - 34)} ${f(W - 2 * M)} 34 re B`);
    p.rect(M, H - M - 38, W - 2 * M, 4, STYLE.palette.accent);
    comicText(p, head, M + 16, H - M - 24, 16, WHITE);
    // Exact chapter narration printed from the SAME story object
    // in a reserved strip BELOW the image; image box ends above
    // the strip and the page tag sits inside it - bottom panel
    // row can never be cropped/covered by footer (24 Dec 2026).
    const strip = chapterNarrationStrip();
    comicImageContain(p, imageNames, imgIndex, img, 20, strip.top, W - 40, H - M - 38 - strip.top);
    p.ops.push(`${STYLE.palette.narration} rg ${BLACK} RG 2.2 w ${M} ${strip.bottom} ${f(W - 2 * M)} ${strip.height} re B`);
    const nlines = wrapText(input.paragraph.replace(/\s+/g, ' ').trim(), 9.5, W - 2 * M - 120).slice(0, 5);
    let ny = strip.top - 18;
    for (const line of nlines) { comicText(p, line, M + 12, ny, 9.5, INK, 0.03); ny -= 13; }
  }
  pageTag(p, pageNumber);
  return p.build();
}
