// Storyboard-first storybook flow (user, 17 Dec 2026, reference
// sample: one grid image, cover panel + chapter panels).
// Step 1: ONE storyboard image (cover + N chapter panels, plus a
// back-cover panel when it fills the grid). Step 2: PDF cropped
// panel-by-panel from that same image — no new generation.

export const STORYBOARD_COST_USD_ESTIMATE = 0.07; // one OpenAI image, high quality

export interface StoryboardPlan {
  storyPages: number;
  cols: number;
  rows: number;
  panels: number; // cols*rows, every cell filled
  hasBackPanel: boolean;
  aspectRatio: '16:9' | '3:2' | '4:3' | '1:1' | '3:4' | '2:3' | '1:2';
}

/** Grid for cover + N chapters (+ back panel when it fills a cell).
 * 5 -> 3x2 (6), 10 -> 4x3 (12 with back), 15 -> 4x4 (16). */
export function storyboardPlan(storyPages: number): StoryboardPlan {
  const base = storyPages + 1; // cover + chapters
  let best: { cols: number; rows: number; panels: number; score: number } | null = null;
  for (let cols = 2; cols <= 7; cols++) {
    for (let rows = 2; rows <= 5; rows++) {
      const panels = cols * rows;
      if (panels < base || panels > base + 1) continue; // at most one back panel fills
      // HD fix (17 Dec 2026): panels must be tall portrait. The PDF
      // picture box is 184x219mm (ratio 0.84) and the picture zone
      // is 58% of panel height, so panel ratio ~0.5 makes the crop
      // ratio ~0.86 — the whole picture shows with no cover-zoom.
      // The old landscape grid (4:3 for 5 pages) gave a 744x486
      // crop zoomed to ~56 effective DPI in the PDF, which read
      // as "photo not HD" even though the storyboard looked fine.
      const targetAspect = (cols / rows) * 0.5;
      const score = Math.abs(Math.log(targetAspect / 0.75)) + (panels - base) * 0.01;
      if (!best || score < best.score) best = { cols, rows, panels, score };
    }
  }
  if (!best) throw new Error(`No storyboard grid for ${storyPages} story pages`);
  const target = (best.cols / best.rows) * 0.487;
  const options: [StoryboardPlan['aspectRatio'], number][] = [
    ['16:9', 16 / 9], ['3:2', 3 / 2], ['4:3', 4 / 3], ['1:1', 1],
    ['3:4', 3 / 4], ['2:3', 2 / 3], ['1:2', 1 / 2],
  ];
  const aspectRatio = options.reduce((a, b) =>
    Math.abs(Math.log(b[1] / target)) < Math.abs(Math.log(a[1] / target)) ? b : a)[0];
  return {
    storyPages, cols: best.cols, rows: best.rows, panels: best.panels,
    hasBackPanel: best.panels === base + 1, aspectRatio,
  };
}

export interface StoryboardPanel {
  kind: 'cover' | 'chapter' | 'back';
  /** Age of the person in this panel (age-progression style,
   * approved sample 17 Dec 2026): chapters mature from the
   * uploaded child's age to an adult ~30; cover/back adult. */
  age?: number;
  /** Scene-matched facial expression for this panel. */
  expression?: string;
  banner: string;   // purple banner line (chapter/back) or kicker (cover)
  title: string;
  paragraph: string; // short, exact text to render ('' for cover subtitle use)
  scene: string;     // illustration description
  outfit: string;    // outfit state for this panel
  footer: string;
}

/** Clean paragraph: single spaces, no double period, ends once. */
export const cleanParagraph = (text: string): string =>
  text.replace(/\s+/g, ' ').trim().replace(/\.{2,}/g, '.').replace(/([.!?])\1+/g, '$1');

/** Shorten to COMPLETE sentences only (proof fault 17 Dec 2026:
 * word-count cutting left "…and my heart." / "…and I had.").
 * Keeps whole sentences while they fit; a first sentence longer
 * than the budget is kept whole rather than cut mid-sentence. */
export const shortComplete = (text: string, maxWords = 34): string => {
  const clean = cleanParagraph(text);
  const sentences = clean.match(/[^.!?]+[.!?]+["']?/g)?.map((x) => x.trim()) || [clean];
  const kept: string[] = [];
  let words = 0;
  for (const sentence of sentences) {
    const n = sentence.split(/\s+/).length;
    if (kept.length && words + n > maxWords) break;
    kept.push(sentence); words += n;
  }
  return cleanParagraph(kept.join(' '));
};
const short = shortComplete;

/** Chapter ages for N story pages: start at the uploaded
 * child's apparent age (~8), mature gradually to adult 30 in
 * the final chapter. 5 -> [8,12,18,24,30] (approved sample). */
export function chapterAges(storyPages: number, startAge = 8, endAge = 30): number[] {
  if (storyPages <= 1) return [endAge];
  const ages = Array.from({ length: storyPages }, (_, i) =>
    Math.round(startAge + (endAge - startAge) * Math.pow(i / (storyPages - 1), 1.2)));
  ages[0] = startAge; ages[storyPages - 1] = endAge;
  for (let i = 1; i < ages.length; i++) ages[i] = Math.max(ages[i], ages[i - 1] + 1);
  ages[storyPages - 1] = endAge;
  return ages;
}

/** Scene-matched expressions across the journey (user rule:
 * NOT smiling in every panel even if the input photo smiles). */
const STAGE_EXPRESSIONS = [
  'thoughtful dreaming expression, slight wonder, not a big smile',
  'focused serious expression while studying/learning',
  'happy proud smile at an achievement',
  'determined concentrating expression, mouth closed, while training/practising',
  'nervous hopeful expression entering college/academy',
  'tired but focused expression in professional training',
  'proud small smile on the first day in the role',
  'serious caring expression while working and helping people',
  'warm confident smile, successful and giving back',
];
export function expressionForChapter(index: number, storyPages: number): string {
  if (storyPages <= 1) return STAGE_EXPRESSIONS[STAGE_EXPRESSIONS.length - 1];
  const at = Math.round((index / (storyPages - 1)) * (STAGE_EXPRESSIONS.length - 1));
  return STAGE_EXPRESSIONS[Math.min(STAGE_EXPRESSIONS.length - 1, at)];
}

/** Exact prompt for the single storyboard image. Text IS rendered
 * in panels (reference format), so the API must not append its
 * no-text suffix for storyboard requests. */
// Distinct camera framing per panel (user, 17 Dec 2026: images
// looked the same in every panel / for every character).
const PANEL_FRAMINGS = [
  'dramatic low-angle hero shot',
  'wide establishing shot showing the whole place',
  'close-up on the person\'s face and hands doing the action',
  'side-profile action shot, person moving left to right',
  'over-the-shoulder shot looking at what the person sees',
  'high-angle shot looking down on the scene',
  'medium shot with the key prop large in the foreground',
  'person small in a big landscape, lots of environment',
];

export function storyboardPrompt(args: {
  plan: StoryboardPlan;
  childName: string;
  gender: 'boy' | 'girl';
  panels: StoryboardPanel[];
  /** Chosen hero/job world, e.g. "Thor — thunder, storm clouds,
   * Asgard-style halls, hammer" or "Doctor — hospital ward...".
   * Scenes must belong to THIS world, not a generic village. */
  world?: string;
}): string {
  const { plan, childName, gender, panels, world } = args;
  if (panels.length !== plan.panels) {
    throw new Error(`Storyboard needs exactly ${plan.panels} panels, got ${panels.length}`);
  }
  const lines = panels.map((p, i) => {
    const pos = `Panel ${i + 1} (row ${Math.floor(i / plan.cols) + 1}, column ${(i % plan.cols) + 1})`;
    if (p.kind === 'cover') {
      return `${pos} FRONT COVER: kicker "${p.banner}", big title "${p.title}", subtitle "${p.paragraph}". Photorealistic picture${p.age ? ` of the same person at age ${p.age}` : ''}${p.expression ? `, expression: ${p.expression}` : ''}: ${p.scene} Framing: ${PANEL_FRAMINGS[i % PANEL_FRAMINGS.length]}. Outfit: ${p.outfit}. Purple footer strip text: "${p.footer}". Title in the sky, never over the face.`;
    }
    if (p.kind === 'back') {
      return `${pos} BACK COVER: purple banner "${p.banner}", title "${p.title}", paragraph "${short(p.paragraph)}". Photorealistic picture${p.age ? ` of the same person at age ${p.age}` : ''}${p.expression ? `, expression: ${p.expression}` : ''}: ${p.scene} Framing: ${PANEL_FRAMINGS[i % PANEL_FRAMINGS.length]}. Outfit: ${p.outfit}. Footer: "${p.footer}".`;
    }
    return `${pos}: purple banner "${p.banner}", title "${p.title}", paragraph "${short(p.paragraph)}". Photorealistic picture${p.age ? ` of the same person at age ${p.age}` : ''}${p.expression ? `, expression: ${p.expression}` : ''}: ${p.scene} Framing: ${PANEL_FRAMINGS[i % PANEL_FRAMINGS.length]}. Outfit: ${p.outfit}. Footer: "${p.footer}".`;
  });
  return [
    `Create ONE storyboard image: an exact ${plan.cols} columns x ${plan.rows} rows grid of ${plan.panels} equal panels, thin white gutters, panels in order left to right, top to bottom. No extra panels, no empty cells, no text outside the panels.`,
    `FACE + AGE PROGRESSION: the person in EVERY panel is the exact same ${gender} as reference image 1 (original photo), gradually maturing in age panel by panel exactly as each panel's age says — same face, same identity, facial features, eyes, nose, mouth, skin tone and hairline at every age, recognisable at any angle. Only the age matures; the person never changes. The adult in the cover/final panels must clearly look like that same child grown up. Reference image 2 is a face close-up of the same child. Never invent a different child, never repeat the same image.`,
    `STYLE: photorealistic photographs in every panel — real skin, real light, real places. Never cartoon, never illustration, never animated style.`,
    `EXPRESSION RULE: do NOT make the person smile in every panel, even if the reference photo is smiling. Each panel's expression is given per panel and must match its scene (dreaming thoughtful, studying serious, training determined, working caring; smiles only where the panel says). Different pose, camera angle and background in every panel — not all front-facing portraits.`,
    `NO COUNTRY: never mention or show any country, nationality, flag, city name, country-specific uniform, emblem or readable sign anywhere in the images or panel text. Generic school, home, college and workplace settings only.`,
    `Each chapter panel has EXACT vertical layout fractions of panel height: purple banner + title in the top 18%, paragraph on cream from 18% to 33%, large photorealistic picture ONLY from 34% to 92% (picture with its background, no text inside it), footer strip in the bottom 8%. Cover panel: kicker/title/subtitle in the top 26%, photorealistic picture only from 27% to 92%, footer strip bottom 8%. The PDF crops only the picture zone, so never put text inside it and never let the picture enter the text zones. Render every quoted text EXACTLY as written, spelled correctly, no other words anywhere.`,
    `Outfit continuity: age-appropriate everyday/school/training clothes (changing naturally as the person grows) until the suit/uniform-ready panel in the later chapters, then the exact same suit/uniform in every later panel and on the cover. Correct hands with five fingers. Only the people each scene mentions.`,
    `SCENE VARIETY — every panel must look clearly DIFFERENT: a different place/background, different time of day or weather, different camera framing (given per panel), different pose and action in each panel. Each picture must show the exact moment its paragraph describes, at that panel's age, in the world of this story${world ? `: ${world}` : ''}. Never repeat the same background, the same sunset village/town scene, the same standing pose or the same composition in two panels, and never use a generic background that could belong to any other character — locations, props, colours and light must be specific to this hero/job and this chapter's content. The person's identity and facial features stay exactly the same while age, place, pose and expression change panel by panel.`,
    ...lines,
    `The hero of the book is ${childName}. Same person in all ${plan.panels} panels, maturing from child to adult exactly as each panel's age says.`,
  ].join('\n');
}

/** Pure crop geometry: panel rects in reading order, gutter trim. */
export function panelCropRects(
  width: number, height: number, cols: number, rows: number, count: number,
): { x: number; y: number; w: number; h: number }[] {
  const cellW = width / cols;
  const cellH = height / rows;
  const trimX = cellW * 0.012;
  const trimY = cellH * 0.012;
  return Array.from({ length: count }, (_, i) => ({
    x: Math.round((i % cols) * cellW + trimX),
    y: Math.round(Math.floor(i / cols) * cellH + trimY),
    w: Math.round(cellW - trimX * 2),
    h: Math.round(cellH - trimY * 2),
  }));
}

/** Picture-only crop fractions inside a panel (user, 17 Dec 2026:
 * PDF text is native rendered text on top; only the picture with
 * its background is cropped from the storyboard, below the text).
 * Must match the layout fractions ordered in storyboardPrompt. */
export const PICTURE_FRACTIONS = {
  cover: { top: 0.27, bottom: 0.92 },
  chapter: { top: 0.34, bottom: 0.92 },
  back: { top: 0.34, bottom: 0.92 },
} as const;

/** Pure geometry: illustration-only rect per panel, reading order.
 * Excludes banner, title, paragraph and footer zones. */
export function pictureCropRects(
  width: number, height: number, plan: StoryboardPlan, kinds: StoryboardPanel['kind'][],
): { x: number; y: number; w: number; h: number }[] {
  const cells = panelCropRects(width, height, plan.cols, plan.rows, kinds.length);
  return cells.map((cell, i) => {
    const f = PICTURE_FRACTIONS[kinds[i]];
    const y = Math.round(cell.y + cell.h * f.top);
    return { x: cell.x, y, w: cell.w, h: Math.round(cell.y + cell.h * f.bottom) - y };
  });
}

/** Per-row colour stats for one panel, evenly spaced top→bottom.
 * purple = fraction of sampled pixels in the deep-purple banner/
 * footer colour; cream = fraction in the warm cream paragraph
 * colour. Computed from real pixels in storyboardPdf.ts. */
export interface PanelRowStats { purple: number; cream: number }

/** Dynamic picture-zone detection (user screenshot 17 Dec 2026:
 * the generated panel layout did NOT match the prompted 34%
 * illustration start, so fixed-fraction crops kept the baked
 * purple banner + title + paragraph inside the "picture").
 * Finds the baked purple banner band, then the cream paragraph
 * block under it, and starts the crop below that text block —
 * wherever the model actually put it. Footer: solid purple band
 * at the panel bottom is excluded the same way. Any doubt falls
 * back to PICTURE_FRACTIONS, and the result is clamped so it can
 * never eat most of the illustration or keep the text zones. */
export function detectPictureFractions(
  rows: PanelRowStats[], kind: StoryboardPanel['kind'],
): { top: number; bottom: number; detected: boolean } {
  const fallback = PICTURE_FRACTIONS[kind];
  const n = rows.length;
  if (n < 40) return { ...fallback, detected: false };
  const at = (i: number) => i / n;
  const isPurple = (i: number) => rows[i].purple > 0.5;
  const isCream = (i: number) => rows[i].cream > 0.45;

  // Footer: sustained solid-purple band touching the bottom zone.
  let bottom: number = fallback.bottom;
  let footerDetected = false;
  for (let i = n - 1; i >= Math.floor(n * 0.78); i--) {
    if (rows[i].purple > 0.65) {
      let j = i;
      while (j >= 0 && rows[j].purple > 0.5) j--;
      const bandH = at(i - j);
      if (bandH >= 0.02 && bandH <= 0.16) {
        bottom = Math.max(0.8, Math.min(0.97, at(j + 1) - 0.004));
        footerDetected = true;
      }
      break;
    }
  }

  // Baked banner: first sustained purple band in the top 30%.
  let bannerEnd = -1;
  for (let i = 0; i < Math.floor(n * 0.3); i++) {
    if (!isPurple(i)) continue;
    let j = i;
    while (j < n && (isPurple(j) || (j + 1 < n && isPurple(j + 1)))) j++;
    if (at(j - i) >= 0.03) { bannerEnd = j; break; }
    i = j;
  }
  if (bannerEnd < 0) return { top: fallback.top, bottom, detected: footerDetected };

  // Cream paragraph block under the banner (text rows are still
  // mostly cream). Illustration starts where cream stops for a
  // sustained run — small gaps (text lines, rules) are bridged.
  let creamStart = -1;
  for (let i = bannerEnd; i < Math.min(n, bannerEnd + Math.floor(n * 0.12)); i++) {
    if (isCream(i)) { creamStart = i; break; }
  }
  if (creamStart < 0) {
    // Banner but no cream block (e.g. cover title band): crop
    // just below the banner if that is sane, else fallback.
    const top = at(bannerEnd) + 0.004;
    return top >= 0.12 && top <= 0.45
      ? { top, bottom, detected: true }
      : { top: fallback.top, bottom, detected: footerDetected };
  }
  let lastCream = creamStart;
  let gap = 0;
  for (let i = creamStart; i < Math.floor(n * 0.62); i++) {
    if (isCream(i)) { lastCream = i; gap = 0; }
    else if (++gap > Math.max(2, Math.floor(n * 0.025))) break;
  }
  if (at(lastCream - creamStart) < 0.03) {
    return { top: fallback.top, bottom, detected: footerDetected };
  }
  const top = at(lastCream + 1) + 0.004;
  if (top < 0.16 || top > 0.58 || bottom - top < 0.3) {
    return { top: fallback.top, bottom, detected: footerDetected };
  }
  return { top, bottom, detected: true };
}

/** Picture rects using detected zones per panel (stats may be
 * null per panel → fixed-fraction fallback for that panel). */
export function detectedPictureCropRects(
  width: number, height: number, plan: StoryboardPlan,
  kinds: StoryboardPanel['kind'][],
  rowStats: (PanelRowStats[] | null)[],
): { x: number; y: number; w: number; h: number }[] {
  const cells = panelCropRects(width, height, plan.cols, plan.rows, kinds.length);
  return cells.map((cell, i) => {
    const stats = rowStats[i];
    const f = stats
      ? detectPictureFractions(stats, kinds[i])
      : PICTURE_FRACTIONS[kinds[i]];
    const y = Math.round(cell.y + cell.h * f.top);
    return { x: cell.x, y, w: cell.w, h: Math.round(cell.y + cell.h * f.bottom) - y };
  });
}

/** PDF page count: cover + N story + back cover, always. */
export const storyboardPdfPageCount = (storyPages: number): number => storyPages + 4;

export const storyboardButtonLabel = (making: boolean, hasStoryboard: boolean): string =>
  making
    ? 'Creating storyboard…'
    : `${hasStoryboard ? 'Regenerate storyboard' : 'Create storyboard'} (Credits: ~$${STORYBOARD_COST_USD_ESTIMATE.toFixed(2)} for 1 storyboard image)`;

export const pdfButtonEnabled = (hasStoryboard: boolean, making: boolean): boolean =>
  hasStoryboard && !making;
