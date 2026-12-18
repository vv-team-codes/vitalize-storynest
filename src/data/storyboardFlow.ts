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
  /** Emotion-arc label for this panel (sir, 18 Dec 2026). */
  emotion?: string;
  banner: string;   // purple banner line (chapter/back) or kicker (cover)
  title: string;
  paragraph: string; // story text for the PDF (never baked into the image)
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

/** Emotion arc (sir, 18 Dec 2026: "surprised close up images
 * will make it look more realistic", "Joy of victory",
 * "Emotions"). Every chapter gets an explicit, varied emotion —
 * never the same expression twice in a row, never smiling in
 * every panel. A SURPRISED CLOSE-UP lands at the discovery /
 * power / first-success moment and a JOY-OF-VICTORY close-up or
 * medium shot at the rescue / achievement moment, so every book
 * has 1-2 close-up face panels showing emotion clearly; other
 * panels mix medium / wide / action framings. Same arc for
 * Marvel/DC and Occupations, boy and girl. */
export interface ChapterEmotion {
  key: string;
  label: string;
  expression: string;
  framing: string;
  /** PDF feeling sentence template; {child} is substituted. */
  feeling: string;
  milestone: string;
  quote: string;
}

const EMOTION_MASTER: ChapterEmotion[] = [
  { key: 'wonder', label: 'Wonder', expression: 'thoughtful dreaming expression with quiet wonder, eyes wide looking at the dream ahead, not a big smile', framing: 'medium shot, person looking toward the dream in the distance', feeling: 'Inside, {child} felt a quiet wonder, as if a small light had switched on in the heart.', milestone: 'felt wonder at the big dream for the first time', quote: 'Wonder is where every great story begins.' },
  { key: 'nervous', label: 'Nervous Hope', expression: 'nervous hopeful expression, lips pressed, hands held tight, brave eyes', framing: 'over-the-shoulder shot looking at what the person faces', feeling: '{child} felt nervous, but the hope inside was stronger than the fear.', milestone: 'took a brave step even while feeling nervous', quote: 'Courage is feeling nervous and stepping forward anyway.' },
  { key: 'focused', label: 'Focused Study', expression: 'focused serious expression while studying and learning, brow slightly furrowed', framing: 'close side-profile shot at the study desk, book and tools in frame', feeling: 'With full focus, {child} turned every hard page into a small step forward.', milestone: 'learned that focus makes hard things possible', quote: 'Focus today, shine tomorrow.' },
  { key: 'surprised', label: 'Surprised Discovery', expression: 'SURPRISED expression: eyes wide open, eyebrows raised, mouth slightly open in amazement at the discovery in front, real candid shock and delight, not posed', framing: 'CLOSE-UP face shot filling the panel, surprised face large and clear, discovery glowing softly in the background', feeling: 'Then came the surprise — {child} stared with wide eyes, heart thumping, hardly believing what was happening.', milestone: 'met the surprising moment that changed everything', quote: 'Surprises are life tapping you on the shoulder.' },
  { key: 'determined', label: 'Determined Training', expression: 'determined concentrating expression, jaw set, mouth closed, while training and practising', framing: 'side-profile action shot, person moving left to right', feeling: '{child} felt determination burn brighter with every practice.', milestone: 'kept practising with full determination', quote: 'Determination turns practice into power.' },
  { key: 'struggling', label: 'Struggling but Trying', expression: 'struggling frustrated expression, tired eyes, sweat and dust on the face, still refusing to give up', framing: 'low-angle action shot in the middle of the hard moment', feeling: 'It was frustrating and tiring, and some moments {child} wanted to stop — but never did.', milestone: 'pushed through the hardest, most frustrating days', quote: 'Struggle is the price of becoming strong.' },
  { key: 'proud', label: 'Proud Achievement', expression: 'happy proud smile at a hard-earned achievement, chin up, eyes shining', framing: 'medium shot with the achievement large in the foreground', feeling: 'Pride filled {child} from head to toe — the hard work was finally showing.', milestone: 'earned the first proud achievement', quote: 'Small victories grow into big dreams.' },
  { key: 'tired', label: 'Tired but Focused', expression: 'tired but focused expression in professional training, real fatigue, steady eyes', framing: 'wide establishing shot showing the whole training place', feeling: '{child} was tired to the bone, yet the focus never left those steady eyes.', milestone: 'learned the real work, even on tired days', quote: 'Tired hands and a steady heart can do anything.' },
  { key: 'anxious', label: 'Anxious New Beginning', expression: 'anxious hopeful expression entering a new place, deep breath, searching eyes', framing: 'high-angle shot looking down as the person enters the new place', feeling: 'A new beginning made {child} anxious and excited at the very same time.', milestone: 'stepped bravely into a brand-new beginning', quote: 'Every new beginning starts with one brave breath.' },
  { key: 'caring', label: 'Serious and Caring', expression: 'serious caring expression while working and helping people, gentle eyes on the person being helped', framing: 'medium two-shot, person helping someone in the scene', feeling: 'With a serious, caring heart, {child} put every lesson to work for others.', milestone: 'turned the dream into real help for people', quote: 'The best success is helping others succeed too.' },
  { key: 'shocked', label: 'Surprised by Danger', expression: 'SURPRISED alarmed expression: eyes wide, mouth open, reacting in the exact second the problem appears, candid and real', framing: 'CLOSE-UP face shot, alarmed surprised face large, danger blurred behind', feeling: 'Suddenly — surprise and alarm together — {child} saw the problem and knew it was time to act.', milestone: 'faced the sudden problem without running away', quote: 'When trouble surprises you, let courage answer.' },
  { key: 'rescue', label: 'Determined Action', expression: 'intense determined expression in full action, eyes locked on the goal, wind and light on the face', framing: 'dramatic low-angle hero action shot', feeling: 'Every muscle and every thought of {child} was locked on one goal: help, now.', milestone: 'acted with full courage when it mattered most', quote: 'Heroes are made in the moment they choose to help.' },
  { key: 'relief', label: 'Relief and Happy Tears', expression: 'relieved expression with happy tears in the eyes, soft exhausted smile, everyone safe', framing: 'medium shot among the safe, grateful people', feeling: 'Relief washed over {child} like cool rain, and happy tears filled the eyes.', milestone: 'brought everyone safely through', quote: 'Relief is the reward of a brave heart.' },
  { key: 'joy-of-victory', label: 'Joy of Victory', expression: 'JOY OF VICTORY expression: huge genuine joyful smile, eyes shining with happy tears, arms raised or fist pumped in triumph, pure celebration, candid not posed', framing: 'CLOSE-UP to medium shot, joyful victorious face large and clear, celebration around', feeling: 'Then came the joy of victory — {child} laughed and cheered, heart bursting, because the dream had truly come true.', milestone: 'tasted the joy of victory after the long journey', quote: 'Joy of victory belongs to those who never gave up.' },
  { key: 'giving-back', label: 'Warm Giving Back', expression: 'warm confident smile, successful and giving back, kind grateful eyes', framing: 'wide warm shot, person small in a bright hopeful landscape, inspiring others', feeling: 'Now {child} felt warm gratitude, ready to light the same dream in others.', milestone: 'became the dream and shared it with others', quote: 'Dream big, work hard, be kind, and never give up.' },
];

/** Emotion arc for a book of N chapters: sampled from the master
 * journey, with the surprised close-up and joy-of-victory panels
 * guaranteed in every book and no emotion repeated back-to-back. */
export function emotionArcForBook(storyPages: number): ChapterEmotion[] {
  const n = Math.max(1, storyPages);
  if (n === 1) return [EMOTION_MASTER[EMOTION_MASTER.length - 1]];
  const last = EMOTION_MASTER.length - 1;
  const arc = Array.from({ length: n }, (_, i) =>
    EMOTION_MASTER[Math.round((i / (n - 1)) * last)]);
  const byKey = (key: string) => EMOTION_MASTER.find((e) => e.key === key)!;
  // Final chapter is always warm giving-back; the chapter before
  // it is always the joy of victory (rescue/achievement moment).
  arc[n - 1] = byKey('giving-back');
  arc[n - 2] = byKey('joy-of-victory');
  // Surprised close-up at the discovery/first-success moment:
  // keep it if sampling already placed it, else force it in.
  if (!arc.some((e) => e.key === 'surprised')) {
    let at = Math.min(n - 3, Math.max(1, Math.round((n - 1) * 0.35)));
    if (arc[at - 1].key === 'surprised' || arc[at + 1]?.key === 'surprised') at += 1;
    arc[at] = byKey('surprised');
  }
  // Never the same emotion twice in a row.
  for (let i = 1; i < n; i++) {
    if (arc[i].key === arc[i - 1].key) {
      const alt = EMOTION_MASTER.find((e) =>
        e.key !== arc[i - 1].key && e.key !== arc[i + 1]?.key &&
        e.key !== 'joy-of-victory' && e.key !== 'giving-back');
      if (alt) arc[i] = alt;
    }
  }
  return arc;
}

export function emotionForChapter(index: number, storyPages: number): ChapterEmotion {
  const arc = emotionArcForBook(storyPages);
  return arc[Math.min(arc.length - 1, Math.max(0, index))];
}

export function expressionForChapter(index: number, storyPages: number): string {
  return emotionForChapter(index, storyPages).expression;
}

export function framingForChapter(index: number, storyPages: number): string {
  return emotionForChapter(index, storyPages).framing;
}

/** Exact prompt for the single storyboard image. Text IS rendered
 * in panels (reference format), so the API must not append its
 * no-text suffix for storyboard requests. */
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
  // IMAGE-ONLY panels (user 18:08 IST: storyboard-la image
  // mattum create pannitu contents PDF-la add pannu): no baked
  // banner/title/paragraph/footer in the grid; all contents are
  // native text added by the PDF builder from story data.
  const chapterCount = panels.filter((p) => p.kind === 'chapter').length;
  const arc = emotionArcForBook(chapterCount);
  let chapterIdx = -1;
  const lines = panels.map((p, i) => {
    const pos = `Panel ${i + 1} (row ${Math.floor(i / plan.cols) + 1}, column ${(i % plan.cols) + 1})`;
    const kind = p.kind === 'cover' ? 'FRONT COVER PICTURE' : p.kind === 'back' ? 'BACK COVER PICTURE' : 'CHAPTER PICTURE';
    let emotion = '';
    let expression = p.expression || '';
    let framing = 'medium shot, person in the scene';
    if (p.kind === 'chapter') {
      chapterIdx += 1;
      const e = arc[chapterIdx];
      emotion = `EMOTION: ${e.label}. `;
      expression = e.expression;
      framing = e.framing;
    } else if (p.kind === 'cover') {
      emotion = 'EMOTION: Joy of Victory. ';
      expression = 'strong emotional hero expression: joyful victorious confident smile, eyes shining, proud and kind';
      framing = 'strong emotional hero shot, medium close-up, face large and clear, hero world behind';
    } else {
      emotion = 'EMOTION: Warm Giving Back. ';
      framing = 'warm medium shot, grateful smile, waving to the people helped';
    }
    return `${pos} ${kind}: full-bleed photorealistic picture filling the WHOLE panel edge to edge${p.age ? ` of the same person at age ${p.age}` : ''}. ${emotion}Expression: ${expression}: ${p.scene} Framing: ${framing}. Outfit: ${p.outfit}. Keep the whole head and face inside the panel with space above the head.`;
  });
  return [
    `Create ONE storyboard image: an exact ${plan.cols} columns x ${plan.rows} rows grid of ${plan.panels} equal panels, thin white gutters, panels in order left to right, top to bottom. No extra panels, no empty cells, absolutely no text anywhere in the image.`,
    `FACE + AGE PROGRESSION: the person in EVERY panel is the exact same ${gender} as reference image 1 (original photo), gradually maturing in age panel by panel exactly as each panel's age says — same face, same identity, facial features, eyes, nose, mouth, skin tone and hairline at every age, recognisable at any angle. Only the age matures; the person never changes. The adult in the cover/final panels must clearly look like that same child grown up. Reference image 2 is a face close-up of the same child. Never invent a different child, never repeat the same image.`,
    `STYLE: photorealistic photographs in every panel — real skin, real light, real places. Never cartoon, never illustration, never animated style.`,
    `EMOTION RULE: every panel has an explicit EMOTION (given per panel) and the face must show exactly that emotion, clearly readable. Never the same expression twice in a row, and do NOT make the person smile in every panel even if the reference photo is smiling — wonder, nervous, surprised, struggling, tired, caring and relief panels must NOT grin. The SURPRISED panel is a close-up face shot (eyes wide, mouth slightly open, candid amazement at the discovery) and the JOY OF VICTORY panel is a close-up/medium shot of pure triumph (huge genuine smile, shining eyes, celebration). At least those two panels are close-ups; other panels mix medium, wide and action framings as given.`,
    `REALISM: candid real photographs, never posed studio portraits — natural skin texture and pores, real catchlights in the eyes, real tears, sweat or dust on the face where the scene fits, wind and natural light moving across the face and hair. Eyes look at the scene subject (the discovery, the person being helped, the goal), not always at the camera.`,
    `NO COUNTRY: never mention or show any country, nationality, flag, city name, country-specific uniform, emblem or readable sign anywhere in the images. Generic school, home, college and workplace settings only.`,
    `IMAGE ONLY — NO TEXT AT ALL: every panel is one full-bleed photorealistic picture filling the whole panel. NO banner, NO title, NO paragraph, NO footer, NO caption, NO words, NO letters, NO numbers anywhere in any panel. All book contents (titles, story text, page numbers) are added later in the PDF, never in this image.`,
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
  cover: { top: 0.005, bottom: 0.995 },
  chapter: { top: 0.005, bottom: 0.995 },
  back: { top: 0.005, bottom: 0.995 },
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
  for (let i = 0; i < Math.floor(n * 0.08); i++) {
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
  // Slight headroom above the detected picture start so a face
  // near the top of the picture is never cut (user screenshot
  // 17 Dec 2026 18:07 IST); at most a hairline cream edge shows.
  const top = at(lastCream + 1) - 0.006;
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

/** Ultra HD per-panel generation (user approved cost 18 Dec 2026
 * 10:44 IST, Option C quality high): after the storyboard is
 * approved, every panel (cover + N chapters + back = N+2) is
 * generated separately at full image size (~1536px wide target,
 * ~219 DPI in the 178mm PDF picture box) instead of cropping one
 * grid (~571px/panel, ~76 DPI). ~$0.07 per picture: additional
 * 5p ~$0.49, 10p ~$0.84, 15p ~$1.19 (total incl. storyboard
 * ~$0.56 / ~$0.91 / ~$1.26). Standard PDF from storyboard crops
 * stays free. */
/** REMOVED from UI 18 Dec 2026 11:08 IST at user's word: Ultra HD
 * credits waste, no use. Do NOT re-add without his explicit ask.
 * Code below stays dormant only so already-saved Ultra HD books
 * still open and re-download free; no UI path may trigger it. */
export const ULTRA_HD_ENABLED = false;
export const ULTRA_HD_PANEL_COST_USD_ESTIMATE = 0.07;
export const ULTRA_HD_TARGET_WIDTH_PX = 1536;
export const PDF_PICTURE_BOX_MM = 178;
export const ultraHdPanelCount = (storyPages: number): number => storyPages + 2;
export const ultraHdAdditionalCost = (storyPages: number): number =>
  Math.round(ultraHdPanelCount(storyPages) * ULTRA_HD_PANEL_COST_USD_ESTIMATE * 100) / 100;
export const ultraHdTotalCost = (storyPages: number): number =>
  Math.round((STORYBOARD_COST_USD_ESTIMATE + ultraHdAdditionalCost(storyPages)) * 100) / 100;
export const ultraHdEffectiveDpi = (
  widthPx: number = ULTRA_HD_TARGET_WIDTH_PX, boxMm: number = PDF_PICTURE_BOX_MM,
): number => Math.round(widthPx / (boxMm / 25.4));

export const standardPdfButtonLabel = 'Create PDF (no extra credits)';

/** Already-saved Ultra HD set complete? Free re-download only. */
export const ultraHdComplete = (images: (string | null)[], storyPages: number): boolean =>
  images.length === ultraHdPanelCount(storyPages) && images.every(Boolean);

export function ultraHdButtonLabel(args: {
  storyPages: number;
  doneCount: number;
  making: boolean;
  progressDone?: number;
}): string {
  const total = ultraHdPanelCount(args.storyPages);
  if (args.making) return `Creating Ultra HD pictures… ${args.progressDone ?? args.doneCount}/${total}`;
  const remaining = total - Math.min(total, Math.max(0, args.doneCount));
  if (remaining <= 0) return 'Create Ultra HD PDF (free — already made)';
  const cost = (remaining * ULTRA_HD_PANEL_COST_USD_ESTIMATE).toFixed(2);
  return args.doneCount > 0
    ? `Resume Ultra HD PDF (Credits: ~$${cost} for ${remaining} remaining pictures)`
    : `Create Ultra HD PDF (Credits: ~$${cost} for ${total} Ultra HD pictures)`;
}

/** Aspect per panel kind, matching the PDF picture boxes: cover
 * full-page portrait, chapter wide picture, back-cover wide top. */
export const ultraHdAspectRatio = (kind: StoryboardPanel['kind']): '3:4' | '4:3' | '3:2' =>
  kind === 'cover' ? '3:4' : kind === 'back' ? '3:2' : '4:3';

/** Cover + chapters + back, always N+2. When the grid had no back
 * panel (5/15 pages), the back panel is derived from the cover
 * (same adult, same outfit, giving-back moment). */
export function ultraHdPanels(panels: StoryboardPanel[], storyPages: number): StoryboardPanel[] {
  const cover = panels.find((p) => p.kind === 'cover');
  const chapters = panels.filter((p) => p.kind === 'chapter');
  const back = panels.find((p) => p.kind === 'back');
  if (!cover || chapters.length !== storyPages) {
    throw new Error(`Ultra HD needs cover + ${storyPages} chapters, got ${panels.length} panels`);
  }
  const backPanel: StoryboardPanel = back ?? {
    kind: 'back', banner: 'THE END', age: 30,
    expression: 'warm confident smile, giving back',
    emotion: 'Warm Giving Back',
    title: cover.title,
    paragraph: cover.paragraph,
    scene: 'the same person grown up, waving kindly to the people helped, warm hopeful light, giving back and inspiring others',
    outfit: cover.outfit,
    footer: 'ekiddy.com',
  };
  return [cover, ...chapters, backPanel];
}

/** Which storyboard crop locks scene/emotion for an Ultra HD panel
 * (synthesised back panel uses the adult cover crop). */
export function ultraHdReferenceCropIndex(
  ultraIndex: number, storyPages: number, plan: StoryboardPlan,
): number {
  if (ultraIndex <= storyPages) return ultraIndex; // cover + chapters align
  return plan.hasBackPanel ? plan.panels - 1 : 0;
}

/** Stable key for a storyboard image: regenerating the storyboard
 * changes the key (new Ultra HD pictures), retrying the same
 * storyboard keeps it (finished pictures are never re-charged). */
export function storyboardKey(image: string): string {
  let h = 5381;
  const step = Math.max(1, Math.floor(image.length / 4096));
  for (let i = 0; i < image.length; i += step) h = ((h << 5) + h + image.charCodeAt(i)) >>> 0;
  return `${image.length.toString(36)}-${h.toString(36)}`;
}

export const ultraHdRequestId = (projectId: string, key: string, index: number): string =>
  `${projectId}-ultrahd-${key}-${index}`.replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 128);

export const remainingUltraHdIndexes = (
  existing: (string | null)[], storyPages: number,
): number[] => Array.from({ length: ultraHdPanelCount(storyPages) }, (_, i) => i)
  .filter((i) => !existing[i]);

/** Prompt for ONE Ultra HD panel. References sent with it:
 * 1 = original uploaded photo (primary face), 2 = that panel's
 * storyboard crop (scene/emotion/composition lock), 3 = face
 * close-up when available. Image-only, no text, no country. */
export function ultraHdPanelPrompt(args: {
  panel: StoryboardPanel;
  ultraIndex: number; // 0 cover, 1..N chapters, N+1 back
  storyPages: number;
  childName: string;
  gender: 'boy' | 'girl';
  world?: string;
}): string {
  const { panel, ultraIndex, storyPages, childName, gender, world } = args;
  const chapterIdx = ultraIndex - 1;
  let emotionLabel = panel.emotion || '';
  let expression = panel.expression || '';
  let framing = 'warm medium shot, grateful smile, waving to the people helped';
  if (panel.kind === 'chapter') {
    const e = emotionForChapter(chapterIdx, storyPages);
    emotionLabel = e.label;
    expression = e.expression;
    framing = e.framing;
  } else if (panel.kind === 'cover') {
    emotionLabel = 'Joy of Victory';
    expression = 'strong emotional hero expression: joyful victorious confident smile, eyes shining, proud and kind';
    framing = 'strong emotional hero shot, medium close-up, face large and clear, hero world behind, keep the whole head below the top quarter of the picture';
  } else {
    emotionLabel = 'Warm Giving Back';
    expression = expression || 'warm confident smile, giving back, kind grateful eyes';
  }
  return [
    `Create ONE Ultra HD photorealistic picture, full-bleed edge to edge, for a children's storybook${panel.age ? `, showing the same person at age ${panel.age}` : ''}.`,
    `FACE: reference image 1 is the original uploaded photo of the ${gender} — the primary identity. Reference image 2 is the approved storyboard panel for this exact scene; reference image 3 (when present) is a face close-up of the same child. The person must be that exact same ${gender} grown to age ${panel.age ?? 30}: same face, identity, facial features, eyes, nose, mouth, skin tone and hairline, recognisable at any angle. Only the age matures; never invent a different child. Keep the same scene, composition, pose and emotion as reference image 2, rendered sharper and more detailed.`,
    `EMOTION: ${emotionLabel}. Expression: ${expression}. The face must show exactly this emotion, clearly readable; do not grin unless this emotion is joyful. Framing: ${framing}.`,
    `SCENE: ${panel.scene}. Outfit: ${panel.outfit}. Outfit continuity is strict: normal dress before the suit/uniform is earned, the exact same suit/uniform only after.${world ? ` World: ${world}.` : ''}`,
    'STYLE: photorealistic photograph — real skin texture and pores, real catchlights, natural light, candid not posed, eyes looking at the scene subject not always at the camera. Real tears, sweat or dust only where the scene fits. Never cartoon or illustration.',
    'NO COUNTRY: never show any country, nationality, flag, city name, country-specific uniform, emblem or readable sign. Generic settings only.',
    'IMAGE ONLY: absolutely no text, no banner, no title, no paragraph, no caption, no words, no letters, no numbers, no watermark anywhere. Correct hands with five fingers. Only the people the scene mentions. Keep the whole head and face inside the picture with space above the head.',
    `The hero of the book is ${childName}.`,
  ].join('\n');
}
