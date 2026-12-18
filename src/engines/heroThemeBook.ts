// Themed hero storybook engine (backend / code only, 18 Dec 2026).
// One theme per book, ~12 narrated pages, TWO pictures per page:
// a wide cinematic action frame (3:2) and an emotional close-up of
// the hero's face (1:1). Face likeness comes from the uploaded photo
// (reference 1) plus an approved anchor frame: the cover for suit
// pictures, page 1's wide frame for everyday-clothes pictures.

import type { HeroGender } from '../data/superheroes';
import type { PictureOutfit, ThemePicture, ThemeStory } from '../data/heroThemeStories';
import { CINEMA, HERO_PROMPT_CAP, SAFETY, softenHeroPrompt, type HeroImageGenerator } from './heroStorybookPipeline';

export interface ThemeBookOptions {
  childName: string;
  gender?: HeroGender;
  age?: number;
  /** Parent's suit colours, e.g. "red and gold"; theme default otherwise. */
  suitColours?: string;
}

export interface ThemeBook {
  story: ThemeStory;
  childName: string;
  gender: HeroGender;
  age: number;
  suit: string;
  title: string;
}

export const originalSuit = (colours: string) =>
  `an original sleek superhero suit in ${colours}: fitted lightly armoured bodysuit with glowing panel lines, a short cape, gloves and boots, ` +
  'and a plain round light on the chest (no letters, no emblems, no logos); the face is fully uncovered (no mask, no helmet)';

const fillText = (s: string, b: { childName: string; suit: string; colours?: string }) =>
  s.replace(/\{name\}/g, b.childName).replace(/\{suit\}/g, b.colours ? `a sleek hero suit of ${b.colours}` : b.suit);

/** Fill names, suit and colours into a ready-to-print book. */
export function prepareThemeBook(story: ThemeStory, opts: ThemeBookOptions): ThemeBook {
  const childName = (opts.childName || '').trim().replace(/[^\x20-\x7E]/g, '') || 'Our Hero';
  const colours = (opts.suitColours || story.defaultSuitColours).replace(/[^\x20-\x7E]/g, '').slice(0, 80);
  const suit = originalSuit(colours);
  const base = { childName, suit };
  // Printed text gets the short suit phrase; picture prompts get the full one.
  const textBase = { childName, suit, colours };
  const pic = (p: ThemePicture): ThemePicture => ({ ...p, scene: fillText(p.scene, base), acting: fillText(p.acting, base) });
  const filled: ThemeStory = {
    ...story,
    title: fillText(story.title, base),
    cover: pic(story.cover),
    back: { ...pic(story.back), blurb: fillText(story.back.blurb, textBase) },
    pages: story.pages.map((pg) => ({
      ...pg,
      narration: fillText(pg.narration, textBase).replace(/\s+/g, ' '),
      dialogue: fillText(pg.dialogue, textBase),
      wide: pic(pg.wide),
      close: pic(pg.close),
    })),
  };
  return {
    story: filled, childName, suit, title: filled.title,
    gender: opts.gender === 'girl' ? 'girl' : 'boy',
    age: Math.min(15, Math.max(2, Math.round(opts.age || 7))),
  };
}

type Anchor = 'cover' | 'everyday';

function wardrobe(book: ThemeBook, o: PictureOutfit): string {
  if (o === 'everyday') return 'Wardrobe: the same everyday clothes the child wears in reference photo 1 (same colours and style); no costume.';
  if (o === 'transforming') return `Wardrobe: mid-transformation; ribbons of light are forming the hero suit over the everyday clothes from the photo. The finished suit: ${book.suit}.`;
  return `Wardrobe: the hero suit, identical in every suit frame: ${book.suit}.`;
}

function identity(book: ThemeBook, anchors: Anchor[], close: boolean): string {
  const notes = anchors.map((a, i) => a === 'cover'
    ? `Reference image ${i + 2} is an approved frame of this same child in the hero suit: copy the face AND the suit exactly.`
    : `Reference image ${i + 2} is an approved frame of this same child in everyday clothes: copy the face and the clothes.`).join(' ');
  return `IDENTITY LOCK (highest priority): reference image 1 is the real uploaded photo of ${book.childName}, a ${book.age}-year-old ${book.gender}. ` +
    'The hero in this frame IS exactly that child, not a look-alike: same face shape, eyes (shape, colour, spacing), eyebrows, nose, lips, smile and teeth, ears, skin tone, ' +
    'hairline, hair colour, length and texture, same age and body size. Instantly recognisable to the family from any angle. Do not beautify, age up, slim down or change ethnicity. ' +
    'Copy the facial FEATURES, not the expression: the smile in the photo is only for identity, the expression must follow the PERFORMANCE note below. ' +
    (close ? 'This is a CLOSE-UP: the face fills much of the frame, so every facial feature must match the photo precisely. ' : '') + notes;
}

function castNotes(book: ThemeBook, scene: string): string {
  const hits = book.story.cast.filter((c) => scene.includes(c.split(',')[0].replace(/^the /, '')) || scene.includes(c.split(' ')[0]));
  return hits.length ? `Recurring characters (keep identical across the book): ${hits.join('; ')}.` : '';
}

export function themePicturePrompt(book: ThemeBook, p: ThemePicture, anchors: Anchor[], close: boolean): string {
  const prompt = [
    CINEMA,
    identity(book, anchors, close),
    wardrobe(book, p.outfit),
    `SCENE: ${p.scene}.`,
    castNotes(book, p.scene),
    `PERFORMANCE (the emotional heart of this frame): ${p.acting}. Genuine, natural, clearly readable expression that fits this exact moment; never a blank stare or a frozen stock smile.`,
    `CAMERA: ${p.camera}.`,
    `LIGHT: ${p.light}.`,
    'Action may be dramatic and epic, like a family superhero film, but nobody is ever hurt and there is no blood.',
    SAFETY,
  ].filter(Boolean).join(' ').replace(/\s+/g, ' ');
  return prompt.length <= HERO_PROMPT_CAP ? prompt : prompt.slice(0, HERO_PROMPT_CAP - 1).replace(/\s+\S*$/, '') + '.';
}

export interface ThemeJob { slot: string; prompt: string; anchors: Anchor[]; aspectRatio: '16:9' | '1:1' }

const anchorsFor = (o: PictureOutfit): Anchor[] => (o === 'everyday' ? ['everyday'] : o === 'transforming' ? ['everyday', 'cover'] : ['cover']);

/** Every picture of the book in generation order (anchors first). */
export function themeImageJobs(book: ThemeBook): ThemeJob[] {
  const s = book.story;
  const jobs: ThemeJob[] = [
    { slot: 'cover', anchors: [], aspectRatio: '16:9', prompt: themePicturePrompt(book, s.cover, [], false) },
    { slot: 'p01-wide', anchors: [], aspectRatio: '16:9', prompt: themePicturePrompt(book, s.pages[0].wide, [], false) },
  ];
  s.pages.forEach((pg, i) => {
    const n = String(i + 1).padStart(2, '0');
    if (i > 0) jobs.push({ slot: `p${n}-wide`, anchors: anchorsFor(pg.wide.outfit), aspectRatio: '16:9', prompt: themePicturePrompt(book, pg.wide, anchorsFor(pg.wide.outfit), false) });
    jobs.push({ slot: `p${n}-close`, anchors: anchorsFor(pg.close.outfit), aspectRatio: '1:1', prompt: themePicturePrompt(book, pg.close, anchorsFor(pg.close.outfit), true) });
  });
  jobs.push({ slot: 'back', anchors: ['cover'], aspectRatio: '16:9', prompt: themePicturePrompt(book, s.back, ['cover'], false) });
  return jobs;
}

/** Generate all pictures: anchors first, then the rest in parallel. */
export async function generateThemeBookImages(args: {
  book: ThemeBook;
  photo: string;
  generate: HeroImageGenerator;
  concurrency?: number;
  onProgress?: (slot: string, ok: boolean, error?: string) => void;
}): Promise<{ images: Record<string, string>; failures: Array<{ slot: string; error: string }> }> {
  const jobs = themeImageJobs(args.book);
  const images: Record<string, string> = {};
  const failures: Array<{ slot: string; error: string }> = [];
  const run = async (job: ThemeJob) => {
    const extraReferences = job.anchors.map((a) => (a === 'cover' ? images.cover : images['p01-wide'])).filter(Boolean);
    const req = { slot: job.slot, prompt: job.prompt, photo: args.photo, extraReferences, aspectRatio: job.aspectRatio };
    try {
      try { images[job.slot] = await args.generate(req); } catch (e) {
        if (!/refus|safety/i.test(e instanceof Error ? e.message : String(e))) throw e;
        images[job.slot] = await args.generate({ ...req, prompt: softenHeroPrompt(job.prompt) });
      }
      args.onProgress?.(job.slot, true);
    } catch (e) {
      const error = e instanceof Error ? e.message : String(e);
      failures.push({ slot: job.slot, error });
      args.onProgress?.(job.slot, false, error);
    }
  };
  await Promise.all(jobs.slice(0, 2).map(run));
  const rest = jobs.slice(2);
  let next = 0;
  const limit = Math.max(1, args.concurrency ?? 3);
  await Promise.all(Array.from({ length: limit }, async (_, w) => {
    await new Promise((r) => setTimeout(r, w * 3500));
    while (next < rest.length) await run(rest[next++]);
  }));
  return { images, failures };
}
