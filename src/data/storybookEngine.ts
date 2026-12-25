// Storybook Generation engine (master prompt, 16 Dec 2026).
//
// Story-first pipeline for the ONE Story Book Generation option:
//   user input -> character profile -> complete story (Story Bible)
//   -> scene plan per chapter -> story validation -> sequential
//   images (front cover FIRST as the approved character reference,
//   then chapters in order, back cover last) -> per-image QC with a
//   capped remake -> PDF (front cover + N story + back cover).
//
// Identity rules that must never regress:
// - The ORIGINAL uploaded photo is reference 1 (primary) on every
//   image request. Generated pictures are secondary references only;
//   a generated face never becomes the sole identity source.
// - Prompts are short and face-first (~900 chars). The old 4,400+
//   char prompts repeated the same rules until the face instruction
//   was buried (Thor book, 16 Dec 2026).
// - Saved pages from an older engine version are never silently
//   reused for Continue: an unfinished old book regenerates from
//   the cover; a finished old book still opens/downloads.

import { emotionForChapter } from './storyboardFlow';
import { NO_GARLAND_RULE, OCCUPATION_LOGIC_RULE } from './comicDesign';

export const STORYBOOK_ENGINE_VERSION = 'master-2026-12-18-storyboard-hybrid-english-31';

/** Hard cap on QC remakes per picture (each remake is one more
 * paid image, so the cap is small and stated to the user). */
export const QC_MAX_REMAKES = 1;

/** Short face-first identity instruction. Reference order:
 * 1 original photo, 2 face close-up crop, 3 approved front cover,
 * 4 nearest page in the same outfit state. */
export const FACE_FIRST =
  'Use reference 1 (original photo) + 2 (face close-up) for identity, 3 (cover) for drawn face: exact child, same face/eyes/brows/nose/smile/skin/hair, same age as the photo, never older/younger, instantly recognisable, never a generic cartoon face, face fully visible.';

export const PICTURE_RULES =
  'Style: cartoonistic animation illustration, hand-painted, NOT semi-realistic/photorealistic; lush magical background, people/animals only where logically fitting (Doctor=human patients only, never animal patients), same face/outfit. ' +
  'Correct anatomy, five fingers each. Only named people; animals only where logically fitting; no extra child. ' +
  'Weather/time/light must match the scene. Different pose/framing from every other page. ' +
  'No text, letters, watermark, speech bubble, blank box, frame or banner. Modest, child-safe. ' + OCCUPATION_LOGIC_RULE + ' ' + NO_GARLAND_RULE;

export interface ShortPromptInput {
  /** Exact story beat that must be visibly happening. */
  scene: string;
  /** Exact outfit state for this page, word-for-word stable. */
  outfit: string;
  /** Hero/job prop that must appear (e.g. Thor's hammer), if any. */
  prop?: string;
  /** Cover title space (front cover only). */
  titleSpace?: boolean;
  /** People who must be in the picture, if the scene names them. */
  people?: string;
}

/** Build one short face-first image prompt. No chapter heading or
 * page text inside the prompt (that is how text burns into the
 * picture), no invented outfit/hair, no clear-sky order fighting a
 * rain scene. */
export function buildShortImagePrompt(input: ShortPromptInput): string {
  const parts = [
    FACE_FIRST,
    `Scene, happening now: ${input.scene.trim().replace(/\.?$/, '.')}`,
    `Outfit: ${input.outfit.trim()}`,
  ];
  if (input.prop) parts.push(`Prop: ${input.prop.trim()} — only this character's own prop, no other hero's or job's suit, emblem or tools.`);
  if (input.people) parts.push(`People in the picture: ${input.people.trim()}.`);
  if (input.titleSpace) {
    parts.push('Character in the lower two-thirds, looking toward the viewer; clear sky in the top third for the title, nothing in the top third.');
  }
  parts.push(PICTURE_RULES);
  return parts.join(' ');
}

// ------------------------------------------------------------------
// Character profile (persistent, from the uploaded photo)
// ------------------------------------------------------------------

export interface CharacterProfile {
  /** Primary identity reference: the original uploaded photo. */
  originalPhoto: string;
  gender: 'boy' | 'girl';
  faceShape: string;
  eyes: string;
  eyebrows: string;
  nose: string;
  mouth: string;
  skinTone: string;
  hairstyle: string;
  hairline: string;
  apparentAge: string;
  distinctiveFeatures: string;
  bodyProportions: string;
  originalClothing: string;
  /** Vision description text the profile was derived from, if any. */
  sourceDescription: string;
}

const FROM_PHOTO = 'exactly as in reference 1 (original photo)';

const pick = (text: string, patterns: RegExp[], fallback: string): string => {
  for (const p of patterns) {
    const m = text.match(p);
    if (m) return m[0].trim();
  }
  return fallback;
};

/** Build the persistent character profile. The photo itself stays
 * the primary identity source; text fields only support it and are
 * never used instead of sending the photo. */
export function buildCharacterProfile(args: {
  photo: string;
  gender: 'boy' | 'girl';
  description?: string;
}): CharacterProfile {
  const text = (args.description || '').toLowerCase();
  return {
    originalPhoto: args.photo,
    gender: args.gender,
    faceShape: FROM_PHOTO,
    eyes: pick(text, [/\b(big|bright|dark|brown|black) eyes\b/], FROM_PHOTO),
    eyebrows: FROM_PHOTO,
    nose: FROM_PHOTO,
    mouth: pick(text, [/\b(gentle|big|small|bright) smile\b/], FROM_PHOTO),
    skinTone: pick(text, [/\b(brown|dark brown|light brown|fair|warm brown) skin\b/], FROM_PHOTO),
    hairstyle: pick(
      text,
      [/\b(short|long|curly|wavy|straight|black|dark) (black |dark )?(hair|ponytail|plaits?|braids?)\b/, /\bponytail\b/, /\bplaits?\b/],
      FROM_PHOTO,
    ),
    hairline: FROM_PHOTO,
    apparentAge: pick(text, [/\b\d{1,2}[- ]year[- ]old\b/, /\baged? \d{1,2}\b/], 'the same age as in the photo'),
    distinctiveFeatures: FROM_PHOTO,
    bodyProportions: 'child proportions exactly as in the photo; never an adult body',
    originalClothing: pick(
      text,
      [/\b(red|blue|teal|green|yellow|pink|white|black|navy)[^.]{0,40}\b(shirt|t-shirt|dress|frock|uniform|overalls?|polo)\b/],
      'the everyday clothes in the original photo',
    ),
    sourceDescription: (args.description || '').slice(0, 900),
  };
}

// ------------------------------------------------------------------
// Story Bible + chapter / scene plans + validation
// ------------------------------------------------------------------

export interface ScenePlan {
  action: string;
  pose: string;
  expression: string;
  cameraAngle: string;
  background: string;
  location: string;
  lighting: string;
  weather: string;
  supportingCharacters: string;
  props: string;
  outfitState: string;
  previousConnection: string;
}

export interface ChapterPlan {
  number: number;
  title: string;
  paragraph: string;
  actions: string;
  emotionalState: string;
  scene: ScenePlan;
  location: string;
  timeOfDay: string;
  weather: string;
  outfitState: string;
  /** 'normal' before the suit/uniform exists, 'earned' after. */
  outfitPhase: 'normal' | 'earned';
  supportingCharacters: string;
  props: string;
  previousConnection: string;
  nextSetup: string;
}

export interface StoryBible {
  engineVersion: string;
  childName: string;
  characterType: string;
  theme: string;
  origin: string;
  supportingCharacters: string[];
  locations: string[];
  timeline: string;
  importantObjects: string[];
  costumeProgression: string;
  mainConflict: string;
  resolution: string;
  chapters: ChapterPlan[];
}

const weatherOf = (scene: string): string => {
  const s = scene.toLowerCase();
  if (/rain|flood|storm|wet/.test(s)) return 'rain';
  if (/sunset|evening|dusk/.test(s)) return 'clear evening';
  if (/night|lamp|stars/.test(s)) return 'night';
  if (/sunrise|morning/.test(s)) return 'clear morning';
  return 'clear day';
};

const timeOf = (scene: string): string => {
  const s = scene.toLowerCase();
  if (/sunset|evening|dusk/.test(s)) return 'evening';
  if (/night|lamp|stars/.test(s)) return 'night';
  if (/sunrise|morning/.test(s)) return 'morning';
  return 'daytime';
};

const emotionOf = (scene: string): string => {
  const s = scene.toLowerCase();
  if (/worried|afraid|scared|crying/.test(s)) return 'worried but brave';
  if (/proud|happy|smil|waving|cheering/.test(s)) return 'proud and happy';
  if (/thinking|thoughtful|curious/.test(s)) return 'curious and thoughtful';
  if (/determined|focused/.test(s)) return 'determined';
  return 'kind and brave';
};

const peopleOf = (scene: string): string => {
  const s = scene.toLowerCase();
  const found: string[] = [];
  if (/people|neighbours|neighbors|everyone|crowd/.test(s)) found.push('the people named in the scene');
  if (/children|child|students|friends/.test(s)) found.push('the children named in the scene');
  if (/parents|mother|father|grandfather|grandmother/.test(s)) found.push('the family named in the scene');
  if (/teacher|mentor|senior/.test(s)) found.push('the teacher or mentor named in the scene');
  return found.length ? found.join('; ') : 'only the main child';
};

export interface ChapterSeed {
  title: string;
  paragraph: string;
  scene: string;
  location: string;
  outfitState: string;
  outfitPhase: 'normal' | 'earned';
  props?: string;
}

/** Turn ordered chapter seeds into full chapter + scene plans.
 * The story is complete and validated BEFORE any image is made. */
export function planChapters(seeds: ChapterSeed[]): ChapterPlan[] {
  return seeds.map((seed, i) => {
    const weather = weatherOf(seed.scene);
    const timeOfDay = timeOf(seed.scene);
    const supporting = peopleOf(seed.scene);
    return {
      number: i + 1,
      title: seed.title,
      paragraph: seed.paragraph,
      actions: seed.scene,
      emotionalState: emotionOf(seed.scene),
      scene: {
        action: seed.scene,
        pose: i % 3 === 0 ? 'standing, three-quarter view' : i % 3 === 1 ? 'mid-action, side view' : 'facing the viewer',
        expression: emotionOf(seed.scene),
        cameraAngle: i % 2 === 0 ? 'eye level' : 'slightly from below',
        background: seed.location,
        location: seed.location,
        lighting: weather === 'rain' ? 'soft rainy light' : timeOfDay === 'evening' ? 'warm sunset light' : 'warm daylight',
        weather,
        supportingCharacters: supporting,
        props: seed.props || 'none',
        outfitState: seed.outfitState,
        previousConnection: i === 0 ? 'story opening' : `continues from chapter ${i}: ${seeds[i - 1].title}`,
      },
      location: seed.location,
      timeOfDay,
      weather,
      outfitState: seed.outfitState,
      outfitPhase: seed.outfitPhase,
      supportingCharacters: supporting,
      props: seed.props || 'none',
      previousConnection: i === 0 ? 'story opening' : `after chapter ${i} (${seeds[i - 1].title})`,
      nextSetup: i === seeds.length - 1 ? 'story resolution' : `leads to chapter ${i + 2} (${seeds[i + 1].title})`,
    };
  });
}

export function buildStoryBible(args: {
  childName: string;
  characterType: string;
  theme: string;
  origin: string;
  costumeProgression: string;
  mainConflict: string;
  resolution: string;
  importantObjects?: string[];
  seeds: ChapterSeed[];
}): StoryBible {
  const chapters = planChapters(args.seeds);
  return {
    engineVersion: STORYBOOK_ENGINE_VERSION,
    childName: args.childName,
    characterType: args.characterType,
    theme: args.theme,
    origin: args.origin,
    supportingCharacters: [...new Set(chapters.map((c) => c.supportingCharacters))],
    locations: [...new Set(chapters.map((c) => c.location))],
    timeline: chapters.map((c) => `${c.number}. ${c.title}`).join(' -> '),
    importantObjects: args.importantObjects || [],
    costumeProgression: args.costumeProgression,
    mainConflict: args.mainConflict,
    resolution: args.resolution,
    chapters,
  };
}

/** Validate the complete story before any image generation.
 * Returns human-readable problems; empty means approved. */
export function validateStoryBible(bible: StoryBible, expectedChapters: number): string[] {
  const problems: string[] = [];
  const chapters = bible.chapters;
  if (chapters.length !== expectedChapters) {
    problems.push(`Story must have exactly ${expectedChapters} chapters, has ${chapters.length}.`);
  }
  if (chapters.length < 5) problems.push('Story needs at least 5 chapters for a real arc.');
  chapters.forEach((c, i) => {
    if (c.number !== i + 1) problems.push(`Chapter ${i + 1} is misnumbered.`);
    if (!c.title.trim()) problems.push(`Chapter ${i + 1} has no title.`);
    if (!c.paragraph.trim()) problems.push(`Chapter ${i + 1} has no story paragraph.`);
    if (!c.scene.action.trim()) problems.push(`Chapter ${i + 1} has no scene.`);
    if (!c.outfitState.trim()) problems.push(`Chapter ${i + 1} has no outfit state.`);
  });
  // Outfit progression: normal first, earned after, never back.
  const firstEarned = chapters.findIndex((c) => c.outfitPhase === 'earned');
  if (firstEarned === -1) problems.push('The suit/uniform is never earned.');
  if (firstEarned === 0) problems.push('The suit/uniform appears before it is earned.');
  if (firstEarned > 0 && chapters.slice(firstEarned).some((c) => c.outfitPhase !== 'earned')) {
    problems.push('Outfit goes back to normal dress after the suit/uniform is earned.');
  }
  // Origin must be told before the outfit is earned.
  if (!bible.origin.trim()) problems.push('Power/career origin is missing.');
  // Scenes must differ page to page (no repeated picture as progress).
  const scenes = chapters.map((c) => c.scene.action.trim().toLowerCase());
  if (new Set(scenes).size !== scenes.length) problems.push('Two chapters share the same scene.');
  if (!bible.mainConflict.trim()) problems.push('Main conflict is missing.');
  if (!bible.resolution.trim()) problems.push('Resolution is missing.');
  return problems;
}

// ------------------------------------------------------------------
// Reference order + saved-page versioning + QC decision
// ------------------------------------------------------------------

/** Extra references in strict order: face crop, approved front
 * cover (character reference), nearest same-outfit page. The
 * original photo is sent separately as the primary reference and
 * is never duplicated into the extras. */
export function orderedExtraReferences(args: {
  photo: string;
  faceCrop?: string | null;
  coverAnchor?: string | null;
  sameOutfitPage?: string | null;
}): string[] {
  const refs: string[] = [];
  for (const r of [args.faceCrop, args.coverAnchor, args.sameOutfitPage]) {
    if (r && r !== args.photo && !refs.includes(r)) refs.push(r);
  }
  return refs.slice(0, 3);
}

/** Nearest finished page in the same outfit phase, before index. */
export function nearestSameOutfitPage(
  images: (string | null)[],
  phases: ('normal' | 'earned')[],
  index: number,
): string | null {
  const want = phases[Math.min(index, phases.length - 1)];
  for (let k = Math.min(index, images.length) - 1; k >= 0; k--) {
    if (images[k] && phases[k] === want) return images[k];
  }
  return null;
}

/** Saved pages may be reused on Continue only when they were made
 * by the current engine. Older unfinished books regenerate from
 * the cover instead of mixing old wrong-face pages with new ones. */
export function savedPagesReusable(savedEngineVersion: string | undefined): boolean {
  return savedEngineVersion === STORYBOOK_ENGINE_VERSION;
}

export type QcVerdict = 'pass' | 'remake' | 'accept-with-warning';

/** QC decision with a hard remake cap. `facesFound` is null when
 * no face detector is available on this device — then the picture
 * is accepted with a warning, never silently claimed verified.
 * Identity resemblance cannot be guaranteed by any check here. */
export function qcDecision(args: {
  facesFound: number | null;
  blank: boolean;
  remakesUsed: number;
}): QcVerdict {
  const failed = args.blank || args.facesFound === 0;
  if (!failed) return args.facesFound === null ? 'accept-with-warning' : 'pass';
  return args.remakesUsed < QC_MAX_REMAKES ? 'remake' : 'accept-with-warning';
}

/** Generation order: front cover first (approved character
 * reference), chapters in story order, back cover last. */
export function generationOrder(storyPages: number): ('cover' | number | 'back')[] {
  return ['cover', ...Array.from({ length: storyPages }, (_, i) => i), 'back'];
}

// ------------------------------------------------------------------
// Fuller PDF contents (user 17 Dec 2026 19:50 IST: "contents
// kamiya irukey" — contents are too little). Deterministic per
// chapter from stage/age/role/scene data: a 6-8 sentence story
// paragraph (scene, struggle, action, feeling, lesson), a
// milestone line and an inspiring quote, varied by journey stage
// so no two pages repeat the same text. No country anywhere.
// ------------------------------------------------------------------

export interface ChapterContents {
  paragraph: string;
  milestone: string;
  quote: string;
  stageLine: string;
}

interface StageContent {
  label: string;
  sentences: (child: string, age: number, role: string) => string[];
  milestone: (child: string, age: number) => string;
  quote: string;
}

const STAGE_CONTENTS: StageContent[] = [
  {
    label: 'The Dream Begins',
    sentences: (c, a) => [
      `At ${a} years old, ${c} had a dream that felt bigger than the whole sky.`,
      'Every day the dream came back, while eating, while playing, and even while looking out of the window at school.',
      'Some days it felt too far away, but the dream never left.',
    ],
    milestone: (c, a) => `At age ${a}, ${c} first held the big dream in the heart.`,
    quote: 'Every big journey begins with one small dream.',
  },
  {
    label: 'Studying Hard',
    sentences: (c) => [
      `So ${c} started learning, one page and one question at a time.`,
      'Some lessons were hard and some answers came slowly, but giving up was never part of the plan.',
      'Little by little, the hard things began to feel possible.',
    ],
    milestone: (c, a) => `At age ${a}, ${c} learned that hard work makes hard things easier.`,
    quote: 'Study a little every day, and one day you will know a lot.',
  },
  {
    label: 'A Proud Achievement',
    sentences: (c) => [
      `Then came a day ${c} would never forget, a small victory that felt like a big celebration.`,
      'Friends clapped, teachers smiled, and the dream suddenly looked a little closer.',
      'That proud feeling became fuel for the next step.',
    ],
    milestone: (c, a) => `At age ${a}, ${c} earned the first proud achievement.`,
    quote: 'Small victories grow into big dreams.',
  },
  {
    label: 'Training with Patience',
    sentences: (c) => [
      `Training was not easy, and some days ${c} felt tired and slow.`,
      'But every practice made the hands steadier and the heart braver.',
      'Mistakes became teachers, and patience became a superpower.',
    ],
    milestone: (c, a) => `At age ${a}, ${c} kept practising even on the hard days.`,
    quote: 'Practice slowly, learn deeply, shine brightly.',
  },
  {
    label: 'A New Beginning',
    sentences: (c) => [
      `A new door opened, and ${c} stepped through it with a nervous, hopeful heart.`,
      'Everything looked bigger and newer than before, and that was exciting and scary at the same time.',
      'Taking a deep breath, the next chapter began.',
    ],
    milestone: (c, a) => `At age ${a}, ${c} took the brave step into a new beginning.`,
    quote: 'Be brave enough to begin, even when you feel nervous.',
  },
  {
    label: 'Learning the Real Work',
    sentences: (c, _a, r) => [
      `Now the learning became real work, the true work of a ${r}.`,
      `Long days taught ${c} skills that no book alone could teach.`,
      'Watching, helping and trying again became the rhythm of every day.',
    ],
    milestone: (c, a) => `At age ${a}, ${c} learned the real work from the inside.`,
    quote: 'Real learning happens when your hands and heart work together.',
  },
  {
    label: 'The First Day',
    sentences: (c, _a, r) => [
      `The first real day as a ${r} finally arrived.`,
      `${c} felt proud and a little shy at the same time, remembering the small dream from long ago.`,
      'This was not the end of the journey, but a beautiful new start.',
    ],
    milestone: (c, a) => `At age ${a}, ${c} lived the first real day of the dream.`,
    quote: 'The dream you water every day will one day bloom.',
  },
  {
    label: 'Helping Everyone',
    sentences: (c) => [
      `Day after day, ${c} used every lesson to help people with a kind and serious heart.`,
      'Some days were busy and some problems were tough, but helping always felt worth it.',
      'The dream was no longer only about one person.',
    ],
    milestone: (c, a) => `At age ${a}, ${c} turned the dream into help for everyone.`,
    quote: 'The best success is helping others succeed too.',
  },
  {
    label: 'Giving Back',
    sentences: (c) => [
      `Now grown up, ${c} looked back at the long road with a warm, grateful smile.`,
      'The child who once only dreamed had become someone others could look up to.',
      'And the story was ready to inspire the next little dreamer.',
    ],
    milestone: (c, a) => `At age ${a}, ${c} became the dream and shared it with others.`,
    quote: 'Dream big, work hard, be kind, and never give up.',
  },
];

const STAGE_DIALOGUE: Record<string, (c: string, r: string) => string> = {
  'The Dream Begins': (c) => `"One day, that will be me," ${c} whispered, and the dream felt warm and real.`,
  'Studying Hard': (c) => `"I will learn this, step by step," ${c} said, turning one more page.`,
  'A Proud Achievement': (c) => `"I did it!" ${c} laughed, holding the moment like a treasure.`,
  'Training with Patience': (c) => `"Again," ${c} said softly. "One more try, and I will get it right."`,
  'A New Beginning': (c) => `"I am ready," ${c} said, even though the heart was beating fast.`,
  'Learning the Real Work': (c, r) => `"Show me once more," ${c} asked, watching how a real ${r} works.`,
  'The First Day': (c) => `"This is my day," ${c} smiled, remembering the small child who first dreamed it.`,
  'Helping Everyone': (c) => `"Do not worry, I am here to help," ${c} said with a kind, steady voice.`,
  'Giving Back': (c) => `"Your dream can come true too," ${c} told the little dreamers, and meant every word.`,
};

const splitSentences = (text: string): string[] =>
  (text.replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]+["']?/g) || [])
    .map((s) => s.trim()).filter(Boolean);

/** Fuller chapter contents for the PDF story page. Base story
 * sentences are kept whole (never cut mid-sentence); stage
 * sentences fill the paragraph to 6-8 complete sentences. */
export function chapterContents(args: {
  childName: string;
  role: string;
  baseParagraph: string;
  age?: number;
  index: number;
  total: number;
  /** Seeded panel emotion stored at generation; PDF matches picture. */
  emotionOverride?: { label?: string; feeling?: string; milestone?: string; quote?: string };
}): ChapterContents {
  const child = args.childName.trim() || 'the child';
  const role = args.role.trim() || 'hero';
  const age = args.age; // undefined = hero flow: no age anywhere
  const frac = args.total <= 1 ? 1 : args.index / (args.total - 1);
  const stage = STAGE_CONTENTS[Math.min(STAGE_CONTENTS.length - 1,
    Math.round(frac * (STAGE_CONTENTS.length - 1)))];
  const sentences = splitSentences(args.baseParagraph);
  // Emotion arc (sir, 18 Dec 2026): the paragraph carries this
  // chapter's emotion (surprise, struggle, joy of victory...) so
  // the PDF text matches the picture's face.
  const baseEmotion = emotionForChapter(args.index, args.total);
  const emotion = args.emotionOverride?.label
    ? { ...baseEmotion, label: args.emotionOverride.label,
        feeling: args.emotionOverride.feeling || baseEmotion.feeling,
        milestone: args.emotionOverride.milestone || baseEmotion.milestone,
        quote: args.emotionOverride.quote || baseEmotion.quote }
    : baseEmotion;
  const feeling = emotion.feeling.split('{child}').join(child);
  if (!sentences.some((x) => x.toLowerCase() === feeling.toLowerCase())) {
    sentences.splice(Math.min(2, sentences.length), 0, feeling);
  }
  // Writer-quality touch (user, 18 Dec 2026): one line of the
  // child's own spoken words per chapter, matching the stage,
  // so the story reads like a written book, not a summary.
  const dialogue = STAGE_DIALOGUE[stage.label]?.(child, role);
  const stageIdx = STAGE_CONTENTS.indexOf(stage);
  // Fill to 7 sentences (6 + dialogue line) from this stage,
  // stages (struggle -> action -> feeling -> lesson arc).
  for (const off of [0, 1, -1, 2, -2]) {
    const s = STAGE_CONTENTS[stageIdx + off];
    if (!s) continue;
    for (const extra of s.sentences(child, age ?? 8, role)) {
      if (sentences.length >= (dialogue ? 6 : 7)) break;
      if (!sentences.some((x) => x.toLowerCase() === extra.toLowerCase())) sentences.push(extra);
    }
    if (sentences.length >= (dialogue ? 6 : 7)) break;
  }
  if (dialogue && !sentences.some((x) => x.includes(dialogue))) {
    sentences.splice(Math.max(1, Math.min(sentences.length - 1, 5)), 0, dialogue);
  }
  return {
    paragraph: sentences.slice(0, 8).join(' ').replace(/\.{2,}/g, '.'),
    milestone: age ? `At age ${age}, ${child} ${emotion.milestone}.` : `${child} ${emotion.milestone}.`,
    quote: emotion.quote,
    stageLine: age ? `Chapter ${args.index + 1} of ${args.total} - Age ${age} - ${emotion.label}` : `Chapter ${args.index + 1} of ${args.total} - ${emotion.label}`,
  };
}
