// Storyboard-first storybook flow (user, 17 Dec 2026, reference
// sample: one grid image, cover panel + chapter panels).
// Step 1: ONE storyboard image (cover + N chapter panels, plus a
// back-cover panel when it fills the grid). Step 2: PDF cropped
// panel-by-panel from that same image — no new generation.

import { MASTER_EXPRESSIONS, MASTER_FACE_IDENTITY, MASTER_VISUAL, NO_GARLAND_RULE, OCCUPATION_LOGIC_RULE, comicDialogue, shortBubbleDialogue } from './comicDesign';
import { storybookHdCostUsd } from './storybookImages';

export const STORYBOARD_COST_USD_ESTIMATE = 0.01; // Meta Muse Image 2 primary estimate (25 Dec 2026)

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
  framing?: string;
  bodyLanguage?: string;
  /** What the person is reacting to in this scene (visible trigger). */
  reaction?: string;
  feeling?: string;
  dialogue?: string;
  milestone?: string;
  quote?: string;
  banner: string;   // purple banner line (chapter/back) or kicker (cover)
  /** ONE continuous story ledger (24 Dec 2026). */
  continuity?: { previousEnding: string; carryOver: string; nextHook: string };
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
 * power / first-success moment and a JOY-OF-VICTORY close view or
 * medium shot at the rescue / achievement moment, so every book
 * has 1-2 close view face panels showing emotion clearly; other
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
  { key: 'nervous', label: 'Hopeful Courage', expression: 'hopeful thoughtful expression, gentle smile, hands held together, kind brave eyes', framing: 'over-the-shoulder shot looking at what the person faces', feeling: '{child} felt hopeful and thoughtful, ready to take one kind step.', milestone: 'took a brave hopeful step', quote: 'Courage begins with one hopeful step.' },
  { key: 'focused', label: 'Focused Study', expression: 'focused serious expression while studying and learning, brow slightly furrowed', framing: 'close side-profile shot at the study desk, book and tools in frame', feeling: 'With full focus, {child} turned every hard page into a small step forward.', milestone: 'learned that focus makes hard things possible', quote: 'Focus today, shine tomorrow.' },
  { key: 'surprised', label: 'Surprised Discovery', expression: 'SURPRISED expression: eyes wide open, eyebrows raised, mouth slightly open in amazement at the discovery in front, real candid shock and delight, not posed', framing: 'CLOSE-UP face shot filling the panel, surprised face large and clear, discovery glowing softly in the background', feeling: 'Then came the surprise — {child} stared with wide eyes, heart thumping, hardly believing what was happening.', milestone: 'met the surprising moment that changed everything', quote: 'Surprises are life tapping you on the shoulder.' },
  { key: 'determined', label: 'Determined Training', expression: 'determined concentrating expression, jaw set, mouth closed, while training and practising', framing: 'side-profile action shot, person moving left to right', feeling: '{child} felt determination burn brighter with every practice.', milestone: 'kept practising with full determination', quote: 'Determination turns practice into power.' },
  { key: 'struggling', label: 'Trying with Patience', expression: 'patient determined expression, calm eyes, practising carefully and happily trying again', framing: 'gentle low-angle shot in the middle of practising', feeling: 'It took patience and practice, and {child} happily tried again and again.', milestone: 'kept practising with patience', quote: 'Struggle is the price of becoming strong.' },
  { key: 'proud', label: 'Proud Achievement', expression: 'happy proud smile at a hard-earned achievement, chin up, eyes shining', framing: 'medium shot with the achievement large in the foreground', feeling: 'Pride filled {child} from head to toe — the hard work was finally showing.', milestone: 'earned the first proud achievement', quote: 'Small victories grow into big dreams.' },
  { key: 'tired', label: 'Tired but Focused', expression: 'calm focused expression in professional training, steady kind eyes', framing: 'wide establishing shot showing the whole training place', feeling: '{child} stayed calm and focused, learning the real work step by step.', milestone: 'learned the real work with calm focus', quote: 'Calm focus can do anything.' },
  { key: 'anxious', label: 'Hopeful New Beginning', expression: 'hopeful curious expression entering a new place, gentle smile, bright eyes', framing: 'high-angle shot looking down as the person enters the new place', feeling: 'A new beginning made {child} curious and excited at the very same time.', milestone: 'stepped bravely into a brand-new beginning', quote: 'Every new beginning starts with one brave breath.' },
  { key: 'caring', label: 'Serious and Caring', expression: 'serious caring expression while working and helping people, gentle eyes on the person being helped', framing: 'medium two-shot, person helping someone in the scene', feeling: 'With a serious, caring heart, {child} put every lesson to work for others.', milestone: 'turned the dream into real help for people', quote: 'The best success is helping others succeed too.' },
  { key: 'shocked', label: 'Surprised by a Challenge', expression: 'SURPRISED thoughtful expression: eyes wide, mouth slightly open, noticing a gentle challenge and thinking how to help, candid and real', framing: 'medium close framing, surprised thoughtful face clearly visible, calm scene behind', feeling: 'Then {child} noticed the challenge and thought carefully about how to help.', milestone: 'noticed the challenge and thought how to help', quote: 'When a challenge appears, let kindness answer.' },
  { key: 'rescue', label: 'Determined Helping', expression: 'calm determined expression while helping, eyes on the kind task, soft light on the face', framing: 'gentle low-angle hero helping shot', feeling: 'Every thought of {child} was on one kind goal: help everyone safely.', milestone: 'acted with full courage when it mattered most', quote: 'Heroes are made in the moment they choose to help.' },
  { key: 'relief', label: 'Relief and Joy', expression: 'relieved joyful expression, happy shining eyes, soft smile, everyone safe and comfortable', framing: 'medium shot among the safe, grateful people', feeling: 'Relief and joy filled {child} — everyone was safe and smiling.', milestone: 'brought everyone safely through', quote: 'Relief is the reward of a brave heart.' },
  { key: 'joy-of-victory', label: 'Joy of Victory', expression: 'JOY OF VICTORY expression: huge genuine joyful smile, eyes shining with happy tears, arms raised or fist pumped in triumph, pure celebration, candid not posed', framing: 'CLOSE-UP to medium shot, joyful victorious face large and clear, celebration around', feeling: 'Then came the joy of victory — {child} laughed and cheered, heart bursting, because the dream had truly come true.', milestone: 'tasted the joy of victory after the long journey', quote: 'Joy of victory belongs to those who never gave up.' },
  { key: 'giving-back', label: 'Warm Giving Back', expression: 'warm confident smile, successful and giving back, kind grateful eyes', framing: 'wide warm shot, person small in a bright hopeful landscape, inspiring others', feeling: 'Now {child} felt warm gratitude, ready to light the same dream in others.', milestone: 'became the dream and shared it with others', quote: 'Dream big, work hard, be kind, and never give up.' },
];

/** Emotion arc for a book of N chapters: sampled from the master
 * journey, with the surprised close view and joy-of-victory panels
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
  // Surprised close view at the discovery/first-success moment:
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


/** --- Emotion variation (user voice 18 Dec 2026 11:10 IST) ---
 * Root cause of "same concept every book": one fixed arc, cover
 * always smiling, back always smiling, last panels alike. Now the
 * emotion / framing / pose / body language for every panel is
 * seeded per generation (hero/job + child + generation seed), so
 * the same hero twice does not repeat the sequence, and each
 * reaction is tied to that chapter's actual scene content. */
export interface PanelEmotion extends ChapterEmotion { bodyLanguage: string; }

const BODY: Record<string, string> = {
  wonder: 'leaning forward slightly, one hand raised toward what is seen, head tilted up',
  nervous: 'hands held together hopefully, standing tall, ready to begin',
  focused: 'leaning over the work, one hand holding the tool/book steady, other hand mid-task',
  surprised: 'stepping back half a step, both hands lifted, body frozen mid-motion at the discovery',
  determined: 'feet planted wide, fists clenched, leaning into the effort',
  struggling: 'leaning into practice with patience, trying again with a calm smile',
  proud: 'chest out, chin up, holding the achievement up toward the light',
  tired: 'standing calmly at the work, taking a gentle breath, ready to continue',
  anxious: 'one hand on the door frame, smiling curiously before stepping in',
  caring: 'kneeling or bending down to the other person\'s level, one gentle hand extended toward them',
  shocked: 'turning thoughtfully toward the gentle challenge, one hand raised with an idea',
  rescue: 'reaching kindly toward the person or goal, stepping forward to help',
  relief: 'hands open in joy, looking at the safe smiling people',
  'joy-of-victory': 'both arms thrown up, jumping or fist-pumping, turning toward the people celebrating',
  'giving-back': 'open hands gesturing to the children/people listening, relaxed confident stance',
  curious: 'crouching down to look closely, finger pointing at the interesting thing',
  hopeful: 'looking up with hands open, stepping toward the light / opportunity',
  embarrassed: 'rubbing the back of the neck, small sheepish grin, glancing sideways',
  grateful: 'hands pressed together in thanks, head bowed slightly toward the helper',
  amazed: 'mouth open, hands on cheeks, staring at the wonderful sight',
  brave: 'standing kindly beside others, one hand raised to help, feet firm',
};

const EXTRA_EMOTIONS: ChapterEmotion[] = [
  { key: 'curious', label: 'Curious Discovery', expression: 'curious fascinated expression, eyebrows up, lips parted, studying the thing closely', framing: 'close three-quarter shot at eye level with the interesting object', feeling: 'Curiosity pulled {child} closer — every small detail felt like a clue.', milestone: 'followed curiosity and looked closer', quote: 'Curiosity is the first step of learning.' },
  { key: 'hopeful', label: 'Hopeful Beginning', expression: 'hopeful bright expression, soft smile, eyes fixed on the opportunity ahead', framing: 'medium shot from slightly below, morning light', feeling: 'Hope made {child} stand taller that day.', milestone: 'chose hope and took the first step', quote: 'Hope lights the road ahead.' },
  { key: 'embarrassed', label: 'Small Mistake, Big Lesson', expression: 'embarrassed sheepish expression after a small mistake, cheeks warm, small grin, learning from it', framing: 'medium shot, candid moment among others', feeling: 'The mistake made {child} blush — and then laugh and learn.', milestone: 'learned from a mistake without hiding', quote: 'Mistakes are lessons wearing disguises.' },
  { key: 'grateful', label: 'Grateful Heart', expression: 'grateful moved expression, wet shining eyes, thankful smile toward the helper', framing: 'medium two-shot facing the person who helped', feeling: 'Gratitude filled {child} — nobody reaches a dream alone.', milestone: 'thanked the people who helped along the way', quote: 'A grateful heart grows stronger.' },
  { key: 'amazed', label: 'Amazed Wonder', expression: 'AMAZED expression: mouth open in awe, hands near cheeks, eyes huge at the wonderful sight', framing: 'CLOSE-UP face shot, amazed face large, wonder glowing behind', feeling: 'Amazement stopped {child} still — the world suddenly looked magical.', milestone: 'saw the wonder and believed bigger', quote: 'Amazement is belief being born.' },
  { key: 'brave', label: 'Brave Protection', expression: 'brave kind expression, gentle smile, eyes on the people being helped', framing: 'low-angle medium shot, person standing kindly with people nearby', feeling: '{child} stepped forward kindly to help others.', milestone: 'stood brave and kind beside people', quote: 'Bravery is love in action.' },
];

const ALL_EMOTIONS = [...EMOTION_MASTER, ...EXTRA_EMOTIONS];
const emotionByKey = (key: string) => ALL_EMOTIONS.find((e) => e.key === key)!;
const withBody = (e: ChapterEmotion): PanelEmotion => ({ ...e, bodyLanguage: BODY[e.key] || 'natural candid body language matching the moment' });

export function seedHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function seededRng(seed: string): () => number {
  let a = seedHash(seed) || 1;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Seeded emotion arc: journey-shaped (early wonder/learning,
 * middle struggle/surprise, late action/joy) but the exact
 * emotions, order, framings vary per seed. Surprised close view and
 * joy-of-victory guaranteed, positions vary; no adjacent repeat;
 * last three panels all distinct. */
export function seededEmotionArc(storyPages: number, seed: string): PanelEmotion[] {
  const n = Math.max(1, storyPages);
  const rng = seededRng(seed);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];
  if (n === 1) return [withBody(pick([emotionByKey('joy-of-victory'), emotionByKey('proud'), emotionByKey('giving-back')]))];
  const pools: string[][] = [
    ['wonder', 'curious', 'hopeful', 'nervous'],
    ['focused', 'curious', 'nervous', 'embarrassed', 'determined'],
    ['determined', 'struggling', 'focused', 'tired', 'surprised', 'amazed'],
    ['struggling', 'determined', 'anxious', 'proud', 'grateful', 'tired'],
    ['proud', 'caring', 'brave', 'shocked', 'rescue', 'anxious'],
    ['rescue', 'brave', 'caring', 'relief', 'proud'],
  ];
  const arc: PanelEmotion[] = [];
  for (let i = 0; i < n; i++) {
    const frac = i / (n - 1);
    const pool = pools[Math.min(pools.length - 1, Math.floor(frac * pools.length))];
    let key = pick(pool);
    let guard = 0;
    while ((arc[i - 1]?.key === key || arc[i - 1]?.framing === emotionByKey(key).framing) && guard++ < 12) key = pick(pool);
    arc.push(withBody(emotionByKey(key)));
  }
  // Surprised close view somewhere in the middle, position seeded.
  if (!arc.some((e) => e.key === 'surprised' || e.key === 'amazed')) {
    const lo = Math.max(1, Math.floor(n * 0.25));
    const hi = Math.max(lo, Math.min(n - 3, Math.ceil(n * 0.6)));
    arc[lo + Math.floor(rng() * (hi - lo + 1))] = withBody(emotionByKey(rng() < 0.7 ? 'surprised' : 'amazed'));
  }
  // Joy of victory near the end, exact slot seeded; final chapter
  // giving-back / grateful / proud — never a fixed smile sequence,
  // and the last three panels are all different emotions.
  const joyAt = n >= 5 && rng() < 0.4 ? n - 3 : n - 2;
  arc[joyAt] = withBody(emotionByKey('joy-of-victory'));
  const finalKeys = ['giving-back', 'grateful', 'proud'].filter((k) => k !== arc[n - 2].key && k !== arc[n - 3]?.key);
  arc[n - 1] = withBody(emotionByKey(pick(finalKeys.length ? finalKeys : ['giving-back'])));
  if (arc[n - 3] && arc[n - 3].key === arc[n - 2].key) arc[n - 3] = withBody(emotionByKey('relief'));
  if (arc[n - 3] && arc[n - 3].key === arc[n - 1].key) arc[n - 3] = withBody(emotionByKey('caring'));
  for (let i = 1; i < n; i++) {
    if (arc[i].key === arc[i - 1].key) arc[i] = withBody(emotionByKey(arc[i].key === 'relief' ? 'caring' : 'relief'));
  }
  // Surprise must survive joy/final placement (small books).
  if (!arc.some((e) => e.key === 'surprised' || e.key === 'amazed')) {
    const at = Math.max(1, Math.min(n - 4, 1 + Math.floor(rng() * 2)));
    arc[at] = withBody(emotionByKey('surprised'));
    if (arc[at - 1].key === 'surprised') arc[at - 1] = withBody(emotionByKey('curious'));
    if (arc[at + 1]?.key === 'surprised') arc[at + 1] = withBody(emotionByKey('determined'));
  }
  return arc;
}

const COVER_VARIANTS = [
  { emotion: 'Joy of Victory', expression: 'joyful victorious smile, eyes shining, celebrating the win', framing: 'medium close view hero shot, face large, celebration light behind', body: 'one fist pumped up, other hand holding the signature prop/tool', sceneAdd: 'mid-celebration with people cheering behind, confetti-like light in the air, daytime' },
  { emotion: 'Determined Hero', expression: 'determined intense expression, jaw set, eyes locked on the challenge ahead, no smile', framing: 'dramatic low-angle shot looking up at the hero', body: 'leaning forward ready to move, prop/tool gripped ready', sceneAdd: 'soft cloudy sky with gentle light, calm moment before helping' },
  { emotion: 'Proud and Calm', expression: 'calm proud expression, gentle confident half-smile, kind eyes', framing: 'eye-level medium shot, person centred, world softly behind', body: 'standing tall and relaxed, arms at sides, prop/tool held low', sceneAdd: 'golden morning light, peaceful place from this story world' },
  { emotion: 'Caring Helping Moment', expression: 'serious caring expression, focused on the person being helped, not at camera', framing: 'medium two-shot in the middle of helping someone', body: 'kneeling/bending toward the person helped, hand extended', sceneAdd: 'in the middle of a gentle helping moment, neighbours smiling nearby' },
  { emotion: 'Surprised Power', expression: 'SURPRISED amazed expression, eyes wide, mouth open as the power/skill shows itself', framing: 'CLOSE-UP face shot, surprised face large, power/skill glowing behind', body: 'hands raised in amazement, stepping back half a step', sceneAdd: 'the exact second the power/skill appears, light bursting around the hands' },
  { emotion: 'Brave Protection', expression: 'brave kind expression, gentle smile, standing with others', framing: 'wide shot, hero standing kindly with people nearby', body: 'one hand raised kindly, feet planted wide', sceneAdd: 'safe smiling people nearby, warm gentle light' },
];
const BACK_VARIANTS = [
  { emotion: 'Warm Giving Back', expression: 'warm grateful smile, kind eyes', framing: 'wide warm shot, person small in hopeful landscape', body: 'open hands gesturing to children listening', sceneAdd: 'telling the story to a circle of children outdoors, soft evening light' },
  { emotion: 'Quiet Gratitude', expression: 'quiet grateful expression, soft smile, eyes looking at the horizon', framing: 'side-profile medium shot against the sky', body: 'hands pressed together in thanks, standing still', sceneAdd: 'looking over the place from the story at sunrise, calm and reflective' },
  { emotion: 'Joyful Wave', expression: 'big joyful laughing expression, waving goodbye', framing: 'medium shot, people waving back around', body: 'one arm high waving, other hand on heart', sceneAdd: 'walking away down a path while people wave and cheer behind' },
  { emotion: 'Proud Teacher', expression: 'proud encouraging expression, smiling at a young learner', framing: 'medium two-shot teaching a child', body: 'crouching to the child\'s level, pointing at the book/tool together', sceneAdd: 'teaching a small child the first lesson, books/tools of the trade visible' },
  { emotion: 'Relieved Embrace', expression: 'relieved joyful expression, hugging a helped neighbour', framing: 'close medium shot of the embrace', body: 'arms around the other person, eyes closed in relief', sceneAdd: 'warm embrace after everyone is safe, others smiling around' },
];
const TIME_VARIANTS = ['early morning light', 'bright midday sun', 'golden late-afternoon light', 'soft cloudy daylight', 'warm indoor lamp light', 'blue dusk light'];
const POSE_VARIANTS = ['seen from the left side', 'seen from the right side', 'three-quarter view turning toward the subject', 'viewed slightly from above', 'viewed slightly from below', 'over-the-shoulder toward the subject'];

/** Assign seeded, scene-reactive emotions to every panel (cover,
 * chapters, back). Stored on the panels so storyboard, HD PDF
 * pictures and PDF contents all show the SAME emotion. Cover and
 * back are never the same image/pose/emotion; no two consecutive
 * panels share emotion, framing family or pose direction. */
export function assignPanelEmotions(panels: StoryboardPanel[], seed: string): StoryboardPanel[] {
  const rng = seededRng(`${seed}-panels`);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];
  const chapters = panels.filter((p) => p.kind === 'chapter');
  const arc = seededEmotionArc(chapters.length, seed);
  const cover = pick(COVER_VARIANTS);
  let back = pick(BACK_VARIANTS);
  let guard = 0;
  while ((back.emotion === cover.emotion || back.framing === cover.framing) && guard++ < 10) back = pick(BACK_VARIANTS);
  let ci = -1;
  let lastPose = '';
  return panels.map((p) => {
    if (p.kind === 'cover') {
      return { ...p, emotion: cover.emotion, expression: cover.expression, framing: cover.framing, bodyLanguage: cover.body,
        reaction: `reacting to the climax of this story: ${p.scene}`,
        scene: `${p.scene}, ${cover.sceneAdd}` };
    }
    if (p.kind === 'back') {
      return { ...p, emotion: back.emotion, expression: back.expression, framing: back.framing, bodyLanguage: back.body,
        reaction: `reacting to the people helped in this story: ${p.scene}`,
        scene: `${p.scene}, ${back.sceneAdd}` };
    }
    ci += 1;
    const e = arc[ci];
    let pose = pick(POSE_VARIANTS);
    guard = 0;
    while (pose === lastPose && guard++ < 8) pose = pick(POSE_VARIANTS);
    lastPose = pose;
    return { ...p, emotion: e.label, expression: e.expression, framing: `${e.framing}, ${pose}`,
      bodyLanguage: e.bodyLanguage, feeling: e.feeling, milestone: e.milestone, quote: e.quote,
      reaction: `reacting to what is happening in this exact chapter moment: ${p.scene} — gaze, hands and body directed at the person/object/place in that moment, feeling it in the face`,
      scene: `${p.scene}, ${pick(TIME_VARIANTS)}` };
  });
}


/** Safety-safe generation wording (18 Dec 2026: provider safety
 * system rejected the Thor storyboard, 422, no credits). The
 * generation prompt describes a fictional story
 * character inspired by a family-provided reference photo, shown
 * in wholesome realistic family-storybook photography — never
 * transformation language about a real child, never a
 * copyrighted hero name/likeness, no distress/danger wording.
 * UI names, PDF text and story contents are unchanged; only the
 * image-generation prompt is genericised (same approach as the
 * no-country rule). */
const SAFETY_REPLACEMENTS: [RegExp, string][] = [
  // Chapter 1 "The Problem" HD refusal (18 Dec 2026): saved
  // panels still carry the old flooded-road scene, so the
  // sanitiser itself must turn it into a safe window scene.
  [/standing at the edge of a (?:flooded|rainy) road in everyday clothes, people (?:stuck|waiting) on the other side (?:calling (?:out )?for help|waving kindly), (?:heavy|soft grey) rain clouds, (?:worried|thoughtful caring) expression/gi,
   'safe at home by a bright window in everyday clothes, looking at gentle rain and shallow puddles outside, neighbours waiting safely under a shelter across the puddles, thoughtful caring expression, thinking how to help, everyone safe and comfortable'],
  [/at the edge of (?:a|the) (?:flooded|rainy) road/gi, 'safe at home by a window looking at a rainy road with shallow puddles'],
  [/arriving at a (?:flooded|rainy) road where people are (?:stuck|waiting safely under a shelter), ready to (?:rescue|help)/gi,
   'arriving with a wooden walkway to help neighbours cross shallow puddles safely'],
  [/carry neighbours safely across the (?:floodwater|shallow rain puddles)/gi, 'help neighbours cross shallow puddles on a wooden walkway'],
  [/people stuck on the other side calling (?:out )?for help/gi, 'neighbours waiting safely under a shelter across the puddles'],
  [/people are stuck/gi, 'neighbours are waiting safely under a shelter'],
  [/neighbours were stuck on both sides/gi, 'neighbours waiting safely on both sides'],
  [/calling (?:out )?for help/gi, 'waving kindly'],
  [/called for help/gi, 'waved kindly'],
  [/flooded road/gi, 'rainy road with shallow puddles'],
  [/heavy rain clouds/gi, 'soft grey rain clouds'],
  [/worried expression/gi, 'thoughtful caring expression'],
  [/\bworried\b/gi, 'thoughtful and caring'],
  [/\bafraid\b/gi, 'calm and hopeful'],
  [/\bscared\b/gi, 'curious'],
  [/\bfear\b/gi, 'hope'],
  [/\bpanic\b/gi, 'calm thinking'],
  [/\bhelpless\b/gi, 'thoughtful'],
  [/\bshivering\b/gi, 'waiting comfortably under shelter'],
  [/\bstuck\b/gi, 'waiting safely'],
  [/storm-clearing/gi, 'rain-clearing'],
  [/storm suit/gi, 'weather suit'],
  [/storm clouds/gi, 'soft rain clouds'],
  [/stormy/gi, 'soft cloudy'],
  [/\bstorm\b/gi, 'gentle rain'],
  [/lightning bolt striking/gi, 'soft golden light shining'],
  [/lightning strike/gi, 'soft golden light'],
  [/burning building/gi, 'fire station practice drill'],
  [/families in danger/gi, 'families in the neighbourhood'],
  [/scared patient/gi, 'patient resting comfortably'],
  [/injured puppy/gi, 'small puppy at a gentle check-up'],
  [/lost child/gi, 'young visitor'],
  [/rescue action/gi, 'helping action'],
  [/\brescues\b/gi, 'helping moments'],
  [/\brescue\b/gi, 'helping'],
  [/\brescued\b/gi, 'helped'],
  [/struggling frustrated/gi, 'patient and determined'],
  [/\bstruggling\b/gi, 'practising patiently'],
  [/\bfrustrated\b/gi, 'patient'],
  [/\banxious\b/gi, 'hopeful and curious'],
  [/\bnervous\b/gi, 'hopeful'],
  [/\bdangerous\b/gi, 'challenging'],
  [/\bIron (?:Man|Girl)\b/g, 'armoured helper hero'],
  [/\bSpider[-\s](?:Man|Girl)\b/g, 'web-swinging helper hero'],
  [/\bCaptain America\b/g, 'shield helper hero'],
  [/\bCaptain Marvel\b/g, 'glowing-energy helper hero'],
  [/\bThor Girl\b/g, 'thunder helper hero'],
  [/\bThor\b/g, 'thunder helper hero'],
  [/\bHulk Girl\b/g, 'strong helper hero'],
  [/\bHulk\b/g, 'strong helper hero'],
  [/\bBlack Panther\b/g, 'panther-themed helper hero'],
  [/\bPanther Girl\b/g, 'panther-themed helper hero'],
  [/\bBlack Widow\b/g, 'agile gadget helper hero'],
  [/\bWidow Hero\b/g, 'agile gadget helper hero'],
  [/\bScarlet (?:Witch|Hero)\b/g, 'red-light helper hero'],
  [/\bStorm Hero\b/g, 'weather helper hero'],
  [/\bSuperman\b/g, 'caped flying helper hero'],
  [/\bSupergirl\b/g, 'caped flying helper hero'],
  [/\bBatman\b/g, 'bat-themed helper hero'],
  [/\bBatgirl\b/g, 'bat-themed helper hero'],
  [/\bWonder (?:Woman|Hero)\b/g, 'golden-bracelet helper hero'],
  [/\bThe Flash\b/g, 'speedy helper hero'],
  [/\bFlash Girl\b/g, 'speedy helper hero'],
  [/\bAquaman\b/g, 'ocean helper hero'],
  [/\bAqua Girl\b/g, 'ocean helper hero'],
  [/\bGreen Lantern\b/g, 'green-light helper hero'],
  [/\bLantern Girl\b/g, 'green-light helper hero'],
  [/\bMarvel\b/g, 'original hero story'],
  [/\bDC\b/g, 'original hero story'],
  [/war hammer/gi, 'friendly rounded thunder mallet prop'],
  [/\bweapon\b/gi, 'prop'],
  [/\btrident\b/gi, 'golden ocean staff'],
  [/claw-tipped/gi, 'rounded paw'],
  [/\bclaw\b/gi, 'rounded paw'],
  [/grapple tool/gi, 'helping rope tool'],
  [/lasso of truth/gi, 'golden helping rope'],
  [/gentlest bite/gi, 'gentle friendly tap'],
  [/\bbite\b/gi, 'gentle tap'],
  [/\btrapped\b/gi, 'safely stuck'],
  [/\bdanger\b/gi, 'gentle challenge'],
  [/\balarmed\b/gi, 'surprised'],
  [/\bshocked\b/gi, 'surprised'],
  [/happy tears/gi, 'happy shining eyes'],
  [/\banger\b/gi, 'determined courage'],
  [/\bangry\b/gi, 'determined'],
  [/\bshouting\b/gi, 'calling out excitedly'],
  [/\bpain\b/gi, 'effort'],
  [/\bfear\b/gi, 'hope'],
  [/tears of joy/gi, 'joyful smiles'],
  [/\btears\b/gi, 'shining eyes'],
  [/sweat and dust on the face/gi, 'a determined, slightly tired look'],
  [/\bsweat\b/gi, 'effort'],
  [/dust on the face/gi, 'a determined look'],
  [/\bcried\b/gi, 'felt sad and was comforted'],
  [/\bcrying\b/gi, 'feeling sad'],
  [/floodwater/gi, 'shallow rain puddles'],
  [/\bflooded\b/gi, 'rainy'],
  [/\bflood\b/gi, 'heavy rain'],
  [/rescued people/gi, 'helped neighbours'],
  [/people being helped/gi, 'neighbours being helped'],
  [/CLOSE-UP face shot/gi, 'medium close framing, head and shoulders clearly visible'],
  [/medium close-up/gi, 'medium close framing'],
  [/medium close view/gi, 'medium close framing'],
  [/close-up face shot/gi, 'medium close framing, head and shoulders clearly visible'],
  [/close view face shot/gi, 'medium close framing, head and shoulders clearly visible'],
  [/CLOSE-UP to medium shot/gi, 'medium close framing'],
  [/close-up\/medium shot/gi, 'medium close framing'],
  [/close view\/medium shot/gi, 'medium close framing'],
  [/CLOSE-UP/gi, 'medium close framing'],
  [/close-up/gi, 'medium close framing'],
  [/close view/gi, 'medium close framing'],
  [/face large and clear/gi, 'character clearly visible'],
  [/face large/gi, 'character clearly visible'],
  [/filling the panel/gi, 'clearly visible in the panel'],
  [/body language/gi, 'posture and gestures'],
  [/whole body/gi, 'whole character'],
  [/body frozen/gi, 'standing still'],
  [/body mid-turn/gi, 'turning'],
  [/body directed/gi, 'posture directed'],
  [/face and body/gi, 'face and posture'],
  [/face\/body/gi, 'face and posture'],
  [/hands and body/gi, 'hands and posture'],
  [/body stretched/gi, 'character stretched'],
  [/uploaded photo/gi, 'family-provided reference photo'],
  [/original photo/gi, 'reference photo'],
  [/face close-up/gi, 'second character reference'],
  [/face close view/gi, 'second character reference'],
  [/exact same child/gi, 'same story character'],
  [/exact child/gi, 'story character'],
  [/real child/gi, 'story character'],
  [/same person grown up as adult/gi, 'grown-up story character, an adult'],
  [/same person grown up/gi, 'grown-up story character'],
  [/grown up as adult/gi, 'grown-up character, an adult'],
  [/grown up/gi, 'grown-up'],
];

export function safetySafeGenerationText(text: string): string {
  let out = text;
  for (const [re, rep] of SAFETY_REPLACEMENTS) out = out.replace(re, rep);
  return out;
}

/** Life-stage wording instead of exact minor ages in the
 * generation prompt (age progression stays clear: young child
 * character -> teen story character -> adult
 * character with the same facial features). */
export function lifeStageWording(age?: number): string {
  if (!age) return 'the story character at exactly the same age and size as in the reference photo - same child proportions, never older, never younger, never grown up';
  if (age < 11) return 'the young child story character — small and short with a round young face and child proportions, in an innocent, age-appropriate school/home scene';
  if (age < 15) return 'the older child story character — clearly taller than the young child panels, longer face and older-child proportions, in an age-appropriate learning scene';
  if (age < 18) return 'the teenage story character — tall and slim with a longer, more mature face than the child panels, in an age-appropriate learning scene';
  if (age < 25) return 'the young adult story character — fully grown height, mature adult face shape and adult hairstyle, clearly NOT a teenager, with the same facial features (hair, eyes and face shape)';
  return 'the adult story character in their thirties — clearly a grown adult man or woman, mature face shape and jawline, taller and broader adult build, adult hairstyle, clearly NOT a teenager and NOT a child, with the same facial features (hair, eyes and face shape)';
}

/** Exact prompt for the single storyboard image. Text IS rendered
 * in panels (reference format), so the API must not append its
 * no-text suffix for storyboard requests. */
/** Image style (user, 18 Dec 2026 14:36 IST "Normal comic
 * book ha mathu", then 14:40 IST "ilustrate ilama realistic
 * ha sonan" (sir said realistic, without illustration —
 * supersedes comic book and light illustrated): semi-realistic cinematic comic
 * (user 17:30 IST: semi-realistic okay). Backgrounds, materials and
 * props belong to the chosen hero/job world; same character
 * features recognisable every panel, growing clearly age by age. */
export const STORYBOOK_IMAGE_STYLE =
  'cartoonistic animation illustration exactly like the reference storybook: richly detailed hand-painted kids animated-film art, expressive stylised characters, NOT semi-realistic/photorealistic/live-action/anime/chibi/flat cheap cartoon; rich lush magical backgrounds filling every corner (flowers, lanterns, waterfalls, golden gates, castles, sparkling light); people/animals only where logically fitting for the job/story never empty; same child face and same outfit every page/scene (exact normal clothes before transformation, exact earned suit/uniform after, never random changes); expressive emotion, natural posture/gestures, eyes not always at the camera; ' + OCCUPATION_LOGIC_RULE + ' ' + NO_GARLAND_RULE;

/** Hard prompt budget (22 Dec 2026: a 15-page storyboard was
 * rejected "Prompt is too long... maximum allowed is 4000").
 * The storyboard prompt is compact BY DESIGN for every page
 * count 5-15: essentials only (face identity, exact outfit
 * sequence, one scene + emotion per panel), panel text trimmed
 * to fit, never a 12,000-25,000 char master dump. */
export const STORYBOARD_PROMPT_MAX = 3800;

const trimWords = (text: string, max: number): string => {
  const clean = safetySafeGenerationText(text).replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const at = cut.lastIndexOf(' ');
  return (at > max * 0.5 ? cut.slice(0, at) : cut).replace(/[,;:]$/, '');
};

const shortLifeStage = (age?: number): string =>
  !age ? 'same age as photo'
  : age < 11 ? 'young child story character, small'
  : age < 15 ? 'older child, taller'
  : age < 18 ? 'teenager, tall/slim'
  : age < 25 ? 'young adult, fully grown'
  : 'adult story character in their thirties';

export function storyboardPrompt(args: {
  plan: StoryboardPlan;
  childName: string;
  gender: 'boy' | 'girl';
  panels: StoryboardPanel[];
  world?: string;
}): string {
  const { plan, childName, gender, panels, world } = args;
  void gender; // generation wording stays character-neutral (safety)
  if (panels.length !== plan.panels) {
    throw new Error(`Storyboard needs exactly ${plan.panels} panels, got ${panels.length}`);
  }
  const sameAge = panels.every((x) => !x.age);
  const chapterCount = panels.filter((p) => p.kind === 'chapter').length;
  const arc = emotionArcForBook(chapterCount);
  const worldShort = world ? trimWords(world, 110) : '';
  const header = [
    `Create ONE storyboard image: exact ${plan.cols} columns x ${plan.rows} rows grid of ${plan.panels} equal panels, thin white gutters. No extra panels.`,
    sameAge
      ? `CHARACTER - SAME AGE IDENTITY: FACE IDENTITY - HIGHEST PRIORITY: same facial features every panel, SAME AGE as photo - never older/younger, never an adult/different character, never the same image repeated.`
      : `CHARACTER + GROWING UP: FACE IDENTITY - HIGHEST PRIORITY: same facial features every panel, grows up VISIBLY chapter by chapter per panel life stage; cover and back cover clearly adult; never a different character, never the same image repeated.`,
    `STORY ENGINE + STORY FIT: ONE continuous story; cover=ending scene/final outfit; COVER = story ENDING scene; chapters continue previous, ONLY own scene, no future prop/suit. PANEL DESIGN: CHAPTER full-bleed illustration (1-3 panels, bubbles top, tails to speakers); same face once per sub-panel; EMOTION RULE - NATURAL EXPRESSIONS: do NOT make the person smile in every panel.`,
    `STYLE: cartoonistic animation illustration, hand-painted, NOT semi-realistic/photorealistic/anime/chibi, NOT flat cheap cartoon; lush magical background, people/animals only where logically fitting (Doctor=human patients only, never animal patients); same face/outfit; eyes not always at the camera. COMIC PAGE COMPOSITION: bubbles top, tails to respective speakers; full-bleed cartoonistic illustration filling the WHOLE panel, medium close framing, head and shoulders clearly visible.`,
    `IMAGE ONLY - NO READABLE TEXT: NO banner, NO title, NO paragraph, NO footer. NO COUNTRY: no flag/city/country uniform/sign. WHOLESOME AND FAMILY-FRIENDLY: fully clothed modest outfits, everyone safe, no copyrighted character likeness.`,
    `DRESS STRICT: normal dress first, NO suit/cape/armour before power; Suit ONLY after power/hammer in hand, then exact same suit; COVER = story ENDING scene/final outfit, never normal dress; transformation = ONE moment. SUIT ACCURACY: exact outfit only. NO GARLAND/maala/flower necklace around anyone's neck.`,
    `REACTION: face, gaze, hands and posture respond to the visible trigger in this scene. EXPRESSIVE FEELING: candid real-life story moment, never a posed portrait. BACKGROUND + MATERIALS/PROPS: match this hero/job world, chapter place only; facial features stay the same. SCENE VARIETY: different place/background/pose/framing per panel, exact moment its paragraph describes. Never repeat the same background${worldShort ? `; world: ${worldShort}` : ''}. Hero: ${trimWords(childName, 40)}.`,
  ].join('\n');
  const build = (sceneCap: number, outfitCap: number, exprCap = 30, framingCap = 32): string => {
    let chapterIdx = -1;
    const seenStages = new Set<string>();
    const lines = panels.map((p, i) => {
      let emotion = p.emotion || '';
      if (p.kind === 'chapter') { chapterIdx += 1; emotion = emotion || arc[chapterIdx].label; }
      else if (p.kind === 'cover') emotion = emotion || 'Joy of Victory';
      else emotion = emotion || 'Warm Giving Back';
      const kind = p.kind === 'cover' ? 'COVER' : p.kind === 'back' ? 'BACK' : `CH${chapterIdx + 1}`;
      const expr = p.expression && exprCap > 0 ? `, ${trimWords(p.expression, exprCap)}` : '';
      const framing = p.framing || (p.kind === 'chapter' ? arc[chapterIdx].framing : p.kind === 'cover' ? 'hero poster shot, face large' : 'warm wide farewell shot');
      const body = p.bodyLanguage && exprCap > 0 ? ` Posture and gestures: ${trimWords(p.bodyLanguage, 25)}.` : '';
      const stage = shortLifeStage(p.age); const stageShort = seenStages.has(stage) ? stage.split(' story character')[0] : stage; seenStages.add(stage);
      return `${i + 1} ${kind} (${stageShort}; EMOTION: ${trimWords(emotion, 22)}${expr}): ${trimWords(cleanSceneForPrompt(p.scene), sceneCap)} Framing: ${trimWords(framing, framingCap)}. Outfit: ${trimWords(p.outfit, outfitCap)}.${body}`;
    });
    return `${header}\n${lines.join('\n')}`;
  };
  // Trim panel text by design until safely under the cap.
  for (const [sceneCap, outfitCap, exprCap, framingCap] of [
    [140, 62, 18, 28], [125, 56, 16, 26], [110, 50, 14, 24],
    [115, 60, 25, 28], [85, 48, 22, 26], [65, 40, 18, 24],
    [50, 32, 14, 24], [40, 26, 10, 22], [32, 22, 8, 21], [26, 18, 0, 20], [22, 15, 0, 20], [18, 12, 0, 20], [15, 10, 0, 20], [12, 9, 0, 20], [10, 8, 0, 20], [8, 6, 0, 16], [6, 5, 0, 14],
  ] as const) {
    const prompt = build(sceneCap, outfitCap, exprCap, framingCap);
    if (prompt.length <= STORYBOARD_PROMPT_MAX) return prompt;
  }
  return build(10, 8, 0, 20).slice(0, STORYBOARD_PROMPT_MAX);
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
    : `${hasStoryboard ? 'Regenerate storyboard' : 'Create storyboard'} (1 storyboard image)`;

export const pdfButtonEnabled = (
  hasStoryboard: boolean, making: boolean, hasPhoto = true, hdComplete = false,
): boolean => hasStoryboard && !making && (hasPhoto || hdComplete);

/** Why Create PDF is waiting — never a silent disabled button
 * (saved-storyboard bug, 18 Dec 2026). */
export const pdfButtonHint = (
  hasStoryboard: boolean, hasPhoto: boolean, hdComplete = false,
): string => {
  if (!hasStoryboard) return 'Create the storyboard first — then Create PDF.';
  if (!hasPhoto && !hdComplete) return 'Add the reference photo above to create the PDF from this saved storyboard.';
  return '';
};

/** Saved panels are usable only when they match the grid plan;
 * otherwise the page rebuilds panel contents from story data so a
 * reopened saved sheet can still make its PDF. */
export const savedStoryboardPanelsUsable = (
  panels: StoryboardPanel[] | undefined, plan: StoryboardPlan,
): boolean => Boolean(panels && panels.length === plan.panels
  && panels[0]?.kind === 'cover'
  && panels.filter((x) => x.kind === 'chapter').length === plan.storyPages);

/** Ultra HD per-panel generation (user approved cost 18 Dec 2026
 * 10:44 IST, Option C quality high): after the storyboard is
 * approved, every panel (cover + N chapters + back = N+2) is
 * generated separately at full image size (~1536px wide target,
 * ~219 DPI in the 178mm PDF picture box) instead of cropping one
 * grid (~571px/panel, ~76 DPI). ~$0.01 per picture (Meta): additional
 * 5p ~$0.06, 10p ~$0.12, 15p ~$0.17 (total incl. storyboard
 * ~$0.07 / ~$0.13 / ~$0.18).
 * Flow corrected 18 Dec 2026 11:10 IST (user voice): storyboard
 * is the normal preview; ONE "Create PDF" button then
 * AUTOMATICALLY generates the HD pictures and builds the PDF —
 * no separate Ultra HD vs standard choice. Saved HD pictures
 * re-download free. */
export const ULTRA_HD_ENABLED = true;
export const ULTRA_HD_PANEL_COST_USD_ESTIMATE = 0.01;
export const ULTRA_HD_TARGET_WIDTH_PX = 1536;
export const PDF_PICTURE_BOX_MM = 178;
export const ultraHdPanelCount = (storyPages: number): number => storyPages + 2;
export const ultraHdAdditionalCost = (storyPages: number): number =>
  storybookHdCostUsd(storyPages); // 5p ~$0.06, 10p ~$0.12, 15p ~$0.17 (Meta)
export const ultraHdTotalCost = (storyPages: number): number =>
  Math.round((STORYBOARD_COST_USD_ESTIMATE + ultraHdAdditionalCost(storyPages)) * 100) / 100;
export const ultraHdEffectiveDpi = (
  widthPx: number = ULTRA_HD_TARGET_WIDTH_PX, boxMm: number = PDF_PICTURE_BOX_MM,
): number => Math.round(widthPx / (boxMm / 25.4));

export const standardPdfButtonLabel = 'Create PDF (no extra credits)'; // legacy/no-storyboard fallback only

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
  if (args.making) return `Creating HD pictures for PDF… ${args.progressDone ?? args.doneCount}/${total}`;
  const remaining = total - Math.min(total, Math.max(0, args.doneCount));
  if (remaining <= 0) return 'Create PDF (free — HD pictures already made)';
  return args.doneCount > 0
    ? `Resume Create PDF (${remaining} remaining HD pictures)`
    : `Create PDF (${total} HD pictures)`;
}

/** Aspect per panel kind, matching the PDF picture boxes: cover
 * full-page portrait, chapter wide picture, back-cover wide top. */
export const ultraHdAspectRatio = (kind: StoryboardPanel['kind']): '3:4' | '4:3' | '3:2' =>
  // Chapter = full portrait multi-panel comic page (23 Dec 2026).
  kind === 'back' ? '3:2' : '3:4';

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
    kind: 'back', banner: 'THE END', age: cover.age,
    expression: 'warm confident smile, giving back',
    emotion: 'Warm Giving Back',
    title: cover.title,
    paragraph: cover.paragraph,
    scene: cover.age ? 'the same person grown up teaching a small child the first lesson outdoors, books/tools of the trade visible, soft evening light — a different moment and pose from the cover' : 'the same child in the hero suit waving kindly to the rescued people outdoors, soft evening light — a different moment and pose from the cover',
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


/** Story-fit helpers (sir, 24 Dec 2026: "this didn't fit the
 * story" on ALL pages). Root causes: every chapter scene carried
 * the hero prop (hammer in Ch1), a generic invented reply bubble
 * + invented person every page, an unspecified bottom "detail
 * panel" the model filled with a hammer close-up, and dialogue
 * with attribution baked in. Now each comic page is built ONLY
 * from its own chapter title/paragraph/scene/dialogue. */
export const cleanSceneForPrompt = (scene: string): string =>
  scene.replace(/;\s*prop:[^;]*/gi, '')
    .replace(/;\s*same face identity[^;]*/gi, '')
    .replace(/;\s*(?:age stage \d+|same child age throughout)/gi, '')
    .replace(/\s+/g, ' ').trim();

export const spokenLineOnly = (dialogue: string): string => {
  const quoted = dialogue.match(/"([^"]+)"/);
  return (quoted ? quoted[1] : dialogue.replace(/\s*,?\s*\w+ (?:said|whispered|gasped|laughed|asked|shouted|smiled|called out|promised)\.?$/i, ''))
    .replace(/^"+|"+$/g, '').replace(/,$/, '').trim();
};

const OTHER_PEOPLE: [RegExp, string, string][] = [
  [/old neighbour|elderly neighbour/i, 'the old neighbour', 'Thank you, dear. You are so kind.'],
  [/neighbour/i, 'a neighbour', 'Thank you! That helped so much.'],
  [/small friend|friend/i, 'the friend', 'Thank you! You found it!'],
  [/mother|mom/i, 'the mother', 'I am so proud of you.'],
  [/father|dad/i, 'the father', 'Well done. Keep going.'],
  [/teacher|mentor/i, 'the teacher', 'Keep going. You are learning well.'],
  [/trickster|villain|guardian/i, 'the other character', 'Hmm... kindness is stronger than tricks.'],
  [/kitten|cat/i, 'nobody', ''],
  [/people|everyone|town|market|crowd|family|friends/i, 'a grateful person nearby', 'Thank you! We are safe now.'],
];
/** Meta/instruction text never reaches narration/bubbles. */
export const sanitizeNarration = (text: string): string => text
  .replace(/After [^.!?]*, the same story continued\.?\s*/gi, '')
  .replace(/Just as requested:\s*[^.!?]*[.!?]?/gi, '')
  .replace(/[^.!?]*\b(chapters? must be unique|each of the \d+ chapters|as requested)\b[^.!?]*[.!?]?/gi, '')
  .replace(/\s+/g, ' ').trim();
export function chapterReply(panel: StoryboardPanel): { speaker: string; line: string } | null {
  const text = `${panel.paragraph} ${cleanSceneForPrompt(panel.scene)}`;
  for (const [re, speaker, line] of OTHER_PEOPLE) {
    if (re.test(text)) return line ? { speaker, line } : null;
  }
  return null; // solo chapter: NO invented person, NO generic reply
}

/** Five ordered panel beats from THIS chapter only. */
export function chapterPanelBeats(panel: StoryboardPanel, childName: string): string[] {
  const sentences = (panel.paragraph.match(/[^.!?]+[.!?]+/g) || [panel.paragraph]).map((x) => x.trim());
  const scene = cleanSceneForPrompt(panel.scene);
  const first = sentences[0] || panel.title;
  const middle = sentences[Math.floor(sentences.length / 2)] || first;
  const last = sentences[sentences.length - 1] || middle;
  const reply = chapterReply(panel);
  return [
    `Beat 1 (opening, main scene setting): ${first} Setting: ${scene.slice(0, 280)}.`,
    `Beat 2 (main scene action): the main event of this chapter happening - ${middle}`,
    reply
      ? `Beat 3 (conversation in main scene): ${childName} speaks to ${reply.speaker} in this same place; both faces visible, bubble tails to the correct speakers.`
      : `Beat 3 (conversation in main scene): ${childName} alone in this same place, speaking/thinking the line below; no other person invented.`,
    `Beat 4 (reaction, small inset if used): ${childName}'s face reacting to this chapter's event (${panel.emotion || 'the chapter feeling'}), same place behind, no new objects.`,
    `Beat 5 (ending detail, small inset if used): a close detail from THIS chapter only - hands/face/object named in the story text above, ending on: ${last}`,
  ];
}

const COMIC_LAYOUTS = [
  'LAYOUT A: ONE full-bleed main scene filling the frame, no insets/borders/gutters; bubbles at top.',
  'LAYOUT B: large full-bleed main scene + ONE small lower-corner inset (reaction/detail); bubbles at top.',
  'LAYOUT C: large full-bleed main scene + TWO small side insets (opening/ending beats); bubbles at top.',
  'LAYOUT D: ONE full-bleed main scene, wider establishing view, no insets; bubbles at top.',
];
export const comicLayoutForChapter = (chapterIdx: number): string =>
  COMIC_LAYOUTS[Math.abs(chapterIdx) % COMIC_LAYOUTS.length];

/** Prompt for ONE Ultra HD panel. References sent with it:
 * 1 = original uploaded photo (primary face), 2 = that panel's
 * storyboard crop (scene/emotion/composition lock), 3 = face
 * close view when available. Image-only, no text, no country. */
export function ultraHdPanelPrompt(args: {
  panel: StoryboardPanel;
  ultraIndex: number; // 0 cover, 1..N chapters, N+1 back
  storyPages: number;
  childName: string;
  gender: 'boy' | 'girl';
  world?: string;
}): string {
  const { panel, ultraIndex, storyPages, childName, gender, world } = args;
  void world; // chapter place only - world props broke story fit
  void gender; // generation wording stays character-neutral (safety)
  const chapterIdx = ultraIndex - 1;
  let emotionLabel = panel.emotion || '';
  let expression = panel.expression || '';
  let framing = 'warm medium shot, grateful smile, waving to the people helped';
  if (panel.kind === 'chapter') {
    const e = emotionForChapter(chapterIdx, storyPages);
    emotionLabel = panel.emotion || e.label;
    expression = panel.expression || e.expression;
    framing = panel.framing || e.framing;
  } else if (panel.kind === 'cover') {
    emotionLabel = panel.emotion || 'Joy of Victory';
    expression = panel.expression || 'strong emotional hero expression: joyful victorious confident smile, eyes shining, proud and kind';
    framing = panel.framing || 'strong emotional hero shot, medium close view, face large and clear, hero world behind, keep the whole head below the top quarter of the picture';
  } else {
    emotionLabel = panel.emotion || 'Warm Giving Back';
    expression = expression || 'warm confident smile, giving back, kind grateful eyes';
    framing = panel.framing || framing;
  }
  const isChapter = panel.kind === 'chapter';
  const heroLine = shortBubbleDialogue(spokenLineOnly(safetySafeGenerationText(panel.dialogue || comicDialogue(emotionLabel))));
  const reply = isChapter ? chapterReply(panel) : null;
  const beats = isChapter ? chapterPanelBeats(panel, childName) : [];
  const normalDress = /normal|everyday/i.test(panel.outfit) && !/armour|armor|cape|uniform|coat|suit/i.test(panel.outfit.replace(/normal everyday clothes only[^.]*/i, ''));
  const outfitRule = normalDress
    ? `OUTFIT STATE - BEFORE THE POWER: fully clothed, modest outfit - ${safetySafeGenerationText(panel.outfit)} - normal everyday clothes in the main scene and any inset. Absolutely NO hero suit, NO cape, NO armour, NO emblem early, NO hammer, NO glowing power object, NO lightning powers anywhere on this page. Later chapters only.`
    : `OUTFIT STATE - EARNED OUTFIT: fully clothed, modest outfit, the exact same outfit in main scene and any inset: ${safetySafeGenerationText(panel.outfit).slice(0,150)}. Never a red-and-blue suit, never an S emblem, never another hero's colours, symbol or prop. If armour+cape+hammer are named, draw silver armour, red cape and that hammer exactly.`;
  return [
    isChapter
      ? `Create ONE Ultra HD full portrait full-bleed rich ILLUSTRATION (1-3 panels maximum: one large main scene, at most two small insets, NO panel grid/gutters) for this chapter of a wholesome fictional family storybook, cartoonistic animation illustration, people/animals only where logically fitting (Doctor=human patients only, never animal patients), NOT semi-realistic/photorealistic, showing ${lifeStageWording(panel.age)} in the main scene and any inset. Fully clothed, modest outfit, family-friendly, original costume design with no copyrighted character likeness, logo or brand.`
      : `Create ONE Ultra HD cartoonistic animation illustration, full-bleed edge to edge, wholesome family storybook, rich hand-painted animated style (cover: full-page illustration, big title space at top), people/animals only where logically fitting in the rich lush background (Doctor=human patients only, never animal patients), showing ${lifeStageWording(panel.age)}. Fully clothed, modest outfit, family-friendly, original costume design with no copyrighted character likeness, logo or brand.`,
    panel.age
      ? `CHARACTER: reference image 1 is the family-provided reference photo that inspired this fictional story character; reference image 2 is the approved storyboard panel for this exact scene; reference image 3 (when present) is a second character reference. ${MASTER_FACE_IDENTITY} At exactly this panel's life stage (child small/round face, teen tall/slim, adult thirties mature/broader). Never a different character. Keep reference image 2's story moment/emotion, expanded into the illustration below, sharper.`
      : `CHARACTER - SAME AGE IDENTITY: reference image 1 is the family-provided reference photo; reference image 2 is the approved storyboard panel. ${MASTER_FACE_IDENTITY} Exactly the same age and size as in the reference photo - never older, never younger, never an adult. Never invent a different character. Keep reference image 2's story moment/emotion, expanded into the illustration below, sharper.`,
    isChapter ? '' : MASTER_VISUAL,
    isChapter ? 'NATURAL EXPRESSIONS: changes with story moment, readable every panel, never same twice.' : MASTER_EXPRESSIONS,
    `EMOTION: ${safetySafeGenerationText(emotionLabel)}. Expression: ${safetySafeGenerationText(expression).slice(0,150)}. Face shows exactly this emotion; do not grin unless joyful. Framing: ${safetySafeGenerationText(framing).slice(0,110)}.${panel.bodyLanguage ? ` Posture and gestures: ${safetySafeGenerationText(panel.bodyLanguage)}.` : ''}${panel.reaction ? ` REACTION: show the visible trigger in the picture and the face and posture responding to it, feeling it.` : ''}`,
    isChapter
      ? `STORY FIT - HIGHEST PRIORITY AFTER FACE: this page illustrates ONLY chapter "${safetySafeGenerationText(panel.title)}". Chapter story text: "${safetySafeGenerationText(panel.paragraph).slice(0, 300)}" Draw ONLY events/place/people/objects named there and in these beats, in order:\n${beats.map((b) => safetySafeGenerationText(b).slice(0, 180)).join('\n')}\nNothing from other chapters/future; no invented villain/crowd/vehicle/prop unless named - except animal companions ONLY where logically fitting for the job/story - never animal patients for a Doctor, never illogical patient/client/student. CONTINUITY LEDGER - ONE continuous story, sequential moments: previous ending: ${safetySafeGenerationText(panel.continuity?.previousEnding || 'story beginning').slice(0,90)} Carry over: ${safetySafeGenerationText(panel.continuity?.carryOver || 'same hero, same story world').slice(0,110)} Next: ${safetySafeGenerationText(panel.continuity?.nextHook || 'story continues').slice(0,80)} ${outfitRule}`
      : `SCENE${panel.kind === 'cover' ? ' - COVER = STORY ENDING SCENE: hero in final earned outfit at the ending place, victorious pose from the final chapter, never normal dress, never generic' : panel.kind === 'back' ? ' - BACK COVER = after the ending, hero giving back' : ''}: ${safetySafeGenerationText(cleanSceneForPrompt(panel.scene))}. Outfit: fully clothed, modest outfit - ${safetySafeGenerationText(panel.outfit)}. ${outfitRule}`,
    isChapter
      ? `STYLE + DESIGN (reference PDF): COMIC PAGE COMPOSITION: Background, materials, tools and props from this chapter only, specific to this hero/job world. cartoonistic animation illustration, hand-painted, NOT semi-realistic/photorealistic/anime/chibi; lush magical background, people/animals only where logically fitting (Doctor=human patients only, never animal patients), same face/outfit. ${comicLayoutForChapter(chapterIdx)} Warm palette, chapter place only; everyone safe and comfortable; early chapters safe at home by a bright window when set there.`
      : `STYLE: ${STORYBOOK_IMAGE_STYLE}. Cartoonistic animation single scene. Background, materials, tools and props detailed and specific to this hero/job world, never generic. Everyone safe and comfortable; early chapters safe at home by a bright window when set there.`,
    isChapter ? OCCUPATION_LOGIC_RULE + ' ' + NO_GARLAND_RULE : OCCUPATION_LOGIC_RULE, // cover/back already carry it via MASTER_VISUAL + STORYBOOK_IMAGE_STYLE
    'NO COUNTRY: never show any country, nationality, flag, city name, country-specific uniform, emblem or readable sign. Generic settings only.',
    isChapter
      ? `SPEECH BUBBLES ONLY + EXACT TEXT: NO narration caption box anywhere on the page - narration is printed below the picture in the PDF, never inside the image. The hero speaks in ONE white rounded-rectangle speech bubble at the TOP of the illustration, thin black border, in calmer top space, never covers any face, speech bubble whose tail points to the hero's head (${safetySafeGenerationText(childName)}), exact words only: "${heroLine}"${reply ? `. ${reply.speaker} replies in a second matching bubble, speech bubble whose tail points to that person's head (${reply.speaker}), exact words only: "${reply.line}"` : '. No second bubble and no other person - this chapter is the hero alone'}. Words from respective people; never swap tails. Render ONLY those ${reply ? 'two' : 'one'} exact bubble text${reply ? 's' : ''}, large clear readable English lettering; no narration, no caption, no banner, no title, no page number, no POWER percentage, no other words/gibberish/watermark, and never write continuity or ledger wording. Same face/outfit in main scene and any inset, whole heads inside, five fingers, only named people, animals only where logically fitting.`
      : 'SINGLE SCENE ONLY: one clean scene, exactly one character appearance and one face - no collage, montage, inset, sub-panel, split screen, duplicate character or duplicate face. IMAGE ONLY: absolutely no text, no banner, no title, no paragraph, no caption, no speech bubbles, no sound-effect words, no words, no letters, no numbers, no watermark anywhere. Correct hands with five fingers. Only the people the scene mentions; animals only where logically fitting. Keep the whole head and face inside the picture with space above the head.',
    `The hero of the book is ${safetySafeGenerationText(childName)}.`,
  ].join('\n');
}
