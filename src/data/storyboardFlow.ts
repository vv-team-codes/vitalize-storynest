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
  aspectRatio: '16:9' | '3:2' | '4:3' | '1:1' | '3:4';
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
      const targetAspect = (cols / rows) * 0.85; // portrait-ish panels
      const score = Math.abs(Math.log(targetAspect / 1.35)) + (panels - base) * 0.01;
      if (!best || score < best.score) best = { cols, rows, panels, score };
    }
  }
  if (!best) throw new Error(`No storyboard grid for ${storyPages} story pages`);
  const target = (best.cols / best.rows) * 0.85;
  const options: [StoryboardPlan['aspectRatio'], number][] = [
    ['16:9', 16 / 9], ['3:2', 3 / 2], ['4:3', 4 / 3], ['1:1', 1], ['3:4', 3 / 4],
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
  banner: string;   // purple banner line (chapter/back) or kicker (cover)
  title: string;
  paragraph: string; // short, exact text to render ('' for cover subtitle use)
  scene: string;     // illustration description
  outfit: string;    // outfit state for this panel
  footer: string;
}

const short = (text: string, maxWords = 38): string => {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  return words.length <= maxWords ? words.join(' ') : `${words.slice(0, maxWords).join(' ').replace(/[,;:]$/, '')}.`;
};

/** Exact prompt for the single storyboard image. Text IS rendered
 * in panels (reference format), so the API must not append its
 * no-text suffix for storyboard requests. */
export function storyboardPrompt(args: {
  plan: StoryboardPlan;
  childName: string;
  gender: 'boy' | 'girl';
  panels: StoryboardPanel[];
}): string {
  const { plan, childName, gender, panels } = args;
  if (panels.length !== plan.panels) {
    throw new Error(`Storyboard needs exactly ${plan.panels} panels, got ${panels.length}`);
  }
  const lines = panels.map((p, i) => {
    const pos = `Panel ${i + 1} (row ${Math.floor(i / plan.cols) + 1}, column ${(i % plan.cols) + 1})`;
    if (p.kind === 'cover') {
      return `${pos} FRONT COVER: kicker "${p.banner}", big title "${p.title}", subtitle "${p.paragraph}". Illustration: ${p.scene} Outfit: ${p.outfit}. Purple footer strip text: "${p.footer}". Title in the sky, never over the face.`;
    }
    if (p.kind === 'back') {
      return `${pos} BACK COVER: purple banner "${p.banner}", title "${p.title}", paragraph "${short(p.paragraph)}". Illustration: ${p.scene} Outfit: ${p.outfit}. Footer: "${p.footer}".`;
    }
    return `${pos}: purple banner "${p.banner}", title "${p.title}", paragraph "${short(p.paragraph)}". Illustration: ${p.scene} Outfit: ${p.outfit}. Footer: "${p.footer}".`;
  });
  return [
    `Create ONE storyboard image: an exact ${plan.cols} columns x ${plan.rows} rows grid of ${plan.panels} equal panels, thin white gutters, panels in order left to right, top to bottom. No extra panels, no empty cells, no text outside the panels.`,
    `FACE: the child in EVERY panel is the exact same ${gender} as reference image 1 (original photo) — same face, eyes, nose, mouth, skin tone, hairstyle and same age in every panel, recognisable at any angle, only slightly stylised. Reference image 2 is a face close-up of the same child. Never invent a different child.`,
    `Each chapter panel: purple rounded banner at top with the banner text in yellow, chapter title in white inside the banner, short paragraph in dark text on cream below the banner, then a large colourful illustration filling the rest of the panel, small footer text at the very bottom. Render every quoted text EXACTLY as written, spelled correctly, no other words anywhere.`,
    `Outfit continuity: normal everyday clothes exactly as in the photo until the suit/uniform-ready panel, then the exact same suit/uniform in every later panel. Correct hands with five fingers. Only the people each scene mentions.`,
    ...lines,
    `The hero of the book is ${childName}. Same face, same hair, same age in all ${plan.panels} panels.`,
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

export const storyboardButtonLabel = (making: boolean, hasStoryboard: boolean): string =>
  making
    ? 'Creating storyboard…'
    : `${hasStoryboard ? 'Regenerate storyboard' : 'Create storyboard'} (Credits: ~$${STORYBOARD_COST_USD_ESTIMATE.toFixed(2)} for 1 storyboard image)`;

export const pdfButtonEnabled = (hasStoryboard: boolean, making: boolean): boolean =>
  hasStoryboard && !making;
