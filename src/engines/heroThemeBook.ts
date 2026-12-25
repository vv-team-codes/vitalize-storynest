// Themed hero storybook engine (backend / code only, 18 Dec 2026).
// One theme per book, ~12 narrated pages, TWO pictures per page:
// a wide cinematic action frame (3:2) and an emotional close-up of
// the hero's face (1:1). Face likeness comes from the uploaded photo
// (reference 1) plus an approved anchor frame: the cover for suit
// pictures, page 1's wide frame for everyday-clothes pictures.

import type { HeroGender } from '../data/superheroes';
import type { PictureOutfit, ThemePicture, ThemeStory, ThemeStoryPage } from '../data/heroThemeStories';
import { HERO_THEMES, type HeroTheme } from '../data/heroThemes';
import { CARTOON_LOOK, CARTOON_NEGATIVE, CINEMA, HERO_PROMPT_CAP, SAFETY, softenHeroPrompt, type HeroImageGenerator } from './heroStorybookPipeline';
import { adaptPalette, adaptSpecText, effectiveBeat, keyMomentsFor, specForPicture, type SpecPicture } from './heroPromptSpec';
import { heroPromptSpecFor } from '../data/heroPromptSpecs';
import { checkThemeStory, qcSummary } from './heroStoryQc';

/** Strongest softening for a picture the image service refused twice. */
export function calmThemePrompt(prompt: string): string {
  const swaps: Array<[RegExp, string]> = [
    [/\b(wild)?fires?\b|\bflames?\b|\bblaze\w*|\bburn\w*|\bembers?\b|\binferno\b/gi, 'warm orange glow'],
    [/\bsmoke\w*\b|\bash\b/gi, 'soft haze'],
    [/\b(villain|robot|monster|enemy|attack\w*|fight\w*|punch\w*|blast\w*|explo\w*|weapon\w*)\b/gi, 'challenge'],
    [/\b(hurt|injur\w*|wound\w*|blood\w*|victims?)\b/gi, 'tired'],
    [/\b(tense|tensed|fear\w*|afraid|worried|anxious)\b/gi, 'thoughtful'],
    [/\b(sirens?|alarms?|evacuat\w*|emergency)\b/gi, 'busy'],
    [/\b(plung\w*|plummet\w*|crash\w*|falling|sinking|tumbl\w*|nose-down|nosedive\w*)\b/gi, 'gliding'],
    [/\b(mayday|distress)\b/gi, 'call for help'],
    [/\b(disabled|damaged|failing|broken|shattered|snapp\w*|torn|jagged)\b/gi, 'quiet'],
    [/\b(terrified|terrifying|stunned|desperate|panicked|frightened|scared|ominous|apocalyptic|violent\w*|brutal|ferocious|fierce|agony)\b/gi, 'hopeful'],
    [/\b(dangerously|perilously|steep)\b/gi, 'gently'],
    [/\b(tornado|vortex|supercell|funnel)\b/gi, 'big swirling wind'],
    [/\b(tsunami|floodwater|torrent)\b/gi, 'big wave'],
    [/\b(lava|magma|molten|eruption|erupting)\b/gi, 'glowing rock'],
    [/\b(rubble|debris|fissure)\b/gi, 'stones'],
  ];
  let out = softenHeroPrompt(prompt);
  for (const [re, to] of swaps) out = out.replace(re, to);
  return out + CALM_SUFFIX;
}

const CALM_SUFFIX = ' Peaceful storybook illustration: no fire, no smoke, nothing frightening in view; the problem is only suggested by a distant warm glow or the sky.';

/** Calm wording for one picture field (scene, acting, camera, light). */
export function calmWords(text: string): string {
  return calmThemePrompt(text).replace(CALM_SUFFIX, '').replace(/ Gentle, wholesome family-film moment;.*$/, '');
}

export interface ThemeBookOptions {
  childName: string;
  gender?: HeroGender;
  age?: number;
  /** Parent's suit colours, e.g. "red and gold"; theme default otherwise. */
  suitColours?: string;
  /** Optional dedication printed on the Meet the Hero page. */
  dedication?: string;
  look?: PictureLook;
}

export interface ThemeBook {
  story: ThemeStory;
  childName: string;
  gender: HeroGender;
  age: number;
  suit: string;
  /** Suit colours as chosen (or the theme default). */
  colours: string;
  title: string;
  dedication?: string;
  /** 'cartoon' = hand-painted animated look (the movie). Default: the book's realistic look. */
  look?: PictureLook;
}

export type PictureLook = 'realistic' | 'cartoon';

export const originalSuit = (colours: string) =>
  `an original sleek superhero suit in ${colours}: fitted lightly armoured bodysuit with glowing panel lines, a short cape, gloves and boots, ` +
  'all in the same colours, and ONE plain round glowing light in the centre of the chest (no letters, no emblems, no logos); ' +
  'the face is fully uncovered (no mask, no helmet). The suit, cape, gloves, boots and chest light look exactly the same in every picture of the book';

const fillText = (s: string, b: { childName: string; suit: string; colours?: string }) =>
  s.replace(/\{name\}/g, b.childName).replace(/\{suit\}/g, b.colours ? `a sleek hero suit of ${b.colours}` : b.suit);

/** Fill names, suit and colours into a ready-to-print book. */
export function prepareThemeBook(story: ThemeStory, opts: ThemeBookOptions): ThemeBook {
  const childName = (opts.childName || '').trim().replace(/[^\x20-\x7E]/g, '') || 'Our Hero';
  const colours = (opts.suitColours || story.defaultSuitColours).replace(/[^\x20-\x7E]/g, '').trim().toLowerCase().slice(0, 80);
  const suit = story.suit && !(opts.suitColours || '').trim() ? story.suit : originalSuit(colours);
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
    story: filled, childName, suit, colours, title: filled.title, look: opts.look,
    dedication: (opts.dedication || '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[^\x20-\x7E]/g, '').trim().slice(0, 220) || undefined,
    gender: opts.gender === 'girl' ? 'girl' : 'boy',
    age: Math.min(15, Math.max(2, Math.round(opts.age || 7))),
  };
}

type Anchor = 'cover' | 'everyday';

function wardrobe(book: ThemeBook, o: PictureOutfit, sp?: SpecPicture | null): string {
  if (o === 'suit' && sp) {
    const wear = sp.wear ? ` Theme wear on the suit: ${adaptSpecText(sp.spec.suitWear, book.colours, 'the hero')}.` : '';
    if (book.look === 'cartoon') return `Wardrobe: the hero suit, identical in every suit frame: ${book.suit}.${wear}`;
    return `Wardrobe: the hero suit, identical in every suit frame: ${book.suit}; material: matte tactical armour plates over a carbon-fibre underweave with realistic fabric creases, in ${book.colours}.${wear}`;
  }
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
  // A recurring character is described when one of the first words of
  // its description (its name or main noun) appears in the scene.
  const low = scene.toLowerCase();
  const hits = book.story.cast.filter((c) => c.split(/[,(]/)[0].toLowerCase().split(/[^a-z0-9'-]+/)
    .filter((w) => w.length > 3 && !['with', 'that', 'this', 'from', 'their', 'about'].includes(w)).slice(0, 4)
    .some((w) => low.includes(w)));
  return hits.length ? `Recurring characters (keep identical across the book): ${hits.join('; ')}.` : '';
}

export interface PictureContext {
  /** 0-based story page, or the covers. */
  page: number | 'cover' | 'back';
  wide: boolean;
}

const themeSetting = (book: ThemeBook) => HERO_THEMES.find((t) => t.id === book.story.themeId)?.setting || 'a bright, safe city';

export function themePicturePrompt(book: ThemeBook, p0: ThemePicture, anchors: Anchor[], close: boolean, ctx?: PictureContext, calmLevel: 0 | 1 | 2 = 0): string {
  // Last tries for a refused picture: 1 = calm wording, 2 = a simple
  // hopeful moment from the same chapter (no disaster in view).
  const calm = calmLevel > 0;
  const p: ThemePicture = calmLevel === 2
    ? {
        outfit: p0.outfit,
        scene: close
          ? `${book.childName} close-up, a hopeful brave moment in ${themeSetting(book)}`
          : `${book.childName}${p0.outfit === 'everyday' ? '' : ' in the hero suit'} in a calm, hopeful moment in ${themeSetting(book)}, everyone nearby safe and smiling`,
        acting: 'brave, kind and hopeful: a warm determined smile, bright eyes',
        camera: close ? 'emotional close-up' : 'wide cinematic shot',
        light: 'warm golden light',
      }
    : calmLevel === 1
      ? { ...p0, scene: calmWords(p0.scene), acting: calmWords(p0.acting), camera: calmWords(p0.camera), light: calmWords(p0.light) }
      : p0;
  const sp = ctx ? specForPicture(book.story.themeId, book.story.pages.length, ctx.page, ctx.wide, book.story.keyPages) : null;
  const hero = `${book.childName} in the ${book.colours} hero suit`;
  // calm: last-try version for a refused picture (no disaster key moment).
  // Hand-written chapters already stage their own key moments: the spec's
  // scene must not replace the chapter (the Rithvik book's mismatch).
  const keyBeat = sp?.key && !calm && book.story.source !== 'hand' ? sp.beat : null;
  const cartoon = book.look === 'cartoon';
  // Movie pictures are vertical phone-screen frames (the person's sample).
  const tall = cartoon && !close ? `VERTICAL 9:16 FRAME: ${book.childName} large in the foreground, about half the height of the picture, face clearly visible; the others and the setting stacked above and behind; the lowest sixth calm, for captions${ctx?.page === 'cover' ? '; the top third open sky and leaves, for the title' : ''}.` : '';
  const prompt = [
    cartoon ? CARTOON_LOOK : CINEMA,
    sp && !cartoon ? `CINEMATIC STYLE: ${sp.spec.style}.` : '',
    identity(book, anchors, close),
    sp ? `The hero is ${book.childName}, a ${cartoon ? '' : 'real '}${book.age}-year-old child with a child's natural face and body proportions, even in the most epic moment.` : '',
    wardrobe(book, p.outfit, sp),
    `SCENE: ${p.scene}.`,
    tall,
    keyBeat && !p.scene.includes(keyBeat.scene.slice(20, 80)) ? `KEY MOMENT "${keyBeat.title}" (${keyBeat.stage}), stage it exactly like this: ${adaptSpecText(keyBeat.scene, book.colours, hero)}` : '',
    castNotes(book, p.scene),
    `PERFORMANCE (the emotional heart of this frame): ${p.acting}. Genuine, natural, clearly readable expression that fits this exact moment; never a blank stare or a frozen stock smile.`,
    `CAMERA: ${keyBeat ? adaptSpecText(keyBeat.camera, book.colours, hero) : p.camera}.`,
    `LIGHT: ${keyBeat ? adaptSpecText(keyBeat.lighting, book.colours, hero) : p.light}.`,
    sp && !calm && (p.outfit !== 'everyday' || sp.key) ? `PALETTE: ${adaptPalette(sp.beat.palette, book.colours)}.` : '',
    'Action may be dramatic and epic, like a family superhero film, but nobody is ever hurt and there is no blood.',
    book.story.villain ? SAFETY.replace('no villains, danger only from nature', 'any villain is dramatic like in a family cartoon, never gory or horrifying') : SAFETY,
    sp ? `AVOID: ${cartoon ? CARTOON_NEGATIVE : sp.spec.negative}.` : '',
    calm ? CALM_SUFFIX : '',
  ].filter(Boolean).join(' ').replace(/\s+/g, ' ');
  return prompt.length <= HERO_PROMPT_CAP ? prompt : prompt.slice(0, HERO_PROMPT_CAP - 1).replace(/\s+\S*$/, '') + '.';
}

export interface ThemeJob {
  slot: string; prompt: string; anchors: Anchor[]; aspectRatio: '16:9' | '9:16' | '1:1';
  /** Last-try prompts if the image service refuses twice. */
  calm?: string;
  calm2?: string;
}

const anchorsFor = (o: PictureOutfit): Anchor[] => (o === 'everyday' ? ['everyday'] : o === 'transforming' ? ['everyday', 'cover'] : ['cover']);

/** Every picture of the book in generation order (anchors first). */
export function themeImageJobs(book: ThemeBook): ThemeJob[] {
  const s = book.story;
  const job = (slot: string, pic: ThemePicture, anchors: Anchor[], close: boolean, ctx: PictureContext): ThemeJob => ({
    slot, anchors, aspectRatio: close ? '1:1' : book.look === 'cartoon' ? '9:16' : '16:9',
    prompt: themePicturePrompt(book, pic, anchors, close, ctx),
    calm: themePicturePrompt(book, pic, anchors, close, ctx, 1),
    calm2: themePicturePrompt(book, pic, anchors, close, ctx, 2),
  });
  const jobs: ThemeJob[] = [
    job('cover', s.cover, [], false, { page: 'cover', wide: true }),
    job('p01-wide', s.pages[0].wide, [], false, { page: 0, wide: true }),
  ];
  s.pages.forEach((pg, i) => {
    const n = String(i + 1).padStart(2, '0');
    if (i > 0) jobs.push(job(`p${n}-wide`, pg.wide, anchorsFor(pg.wide.outfit), false, { page: i, wide: true }));
    jobs.push(job(`p${n}-close`, pg.close, anchorsFor(pg.close.outfit), true, { page: i, wide: false }));
  });
  jobs.push(job('back', s.back, ['cover'], false, { page: 'back', wide: true }));
  return jobs;
}

/** Generate all pictures: anchors first, then the rest in parallel. */
export async function generateThemeBookImages(args: {
  book: ThemeBook;
  photo: string;
  generate: HeroImageGenerator;
  concurrency?: number;
  onProgress?: (slot: string, ok: boolean, error?: string) => void;
  /** Only these pictures (the animated movie needs the cover, the 12 big scenes and the back). */
  slots?: string[];
}): Promise<{ images: Record<string, string>; failures: Array<{ slot: string; error: string }> }> {
  const jobs = themeImageJobs(args.book).filter((j) => !args.slots || args.slots.includes(j.slot));
  const images: Record<string, string> = {};
  const failures: Array<{ slot: string; error: string }> = [];
  const run = async (job: ThemeJob) => {
    const extraReferences = job.anchors.map((a) => (a === 'cover' ? images.cover : images['p01-wide'])).filter(Boolean);
    const req = { slot: job.slot, prompt: job.prompt, photo: args.photo, extraReferences, aspectRatio: job.aspectRatio };
    try {
      try { images[job.slot] = await args.generate(req); } catch (e) {
        if (!/refus|safety/i.test(e instanceof Error ? e.message : String(e))) throw e;
        try { images[job.slot] = await args.generate({ ...req, prompt: softenHeroPrompt(job.prompt) }); } catch (e2) {
          if (!/refus|safety/i.test(e2 instanceof Error ? e2.message : String(e2))) throw e2;
          // Last try: same people and place, with the hazard only hinted at.
          try { images[job.slot] = await args.generate({ ...req, prompt: job.calm || calmThemePrompt(job.prompt) }); } catch (e3) {
            if (!job.calm2 || !/refus|safety/i.test(e3 instanceof Error ? e3.message : String(e3))) throw e3;
            // Last try: only the child's photo as reference (an anchor frame can carry what the filter refused).
            images[job.slot] = await args.generate({ ...req, prompt: job.calm2, extraReferences: [] });
          }
        }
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

// ---- Stories for every theme (18 Dec 2026) --------------------------
// 1. hand-written story (THEME_STORIES) when the theme has one;
// 2. otherwise a fresh story from the writer service
//    (api/generate-hero-story.js, ChatGPT, ~2-3 minutes);
// 3. if the writer is unavailable, a backup story built from the
//    theme outline, so a parent always gets a book.


export async function writeThemeStory(apiBase: string, theme: HeroTheme, opts: { gender: HeroGender; age: number; pages?: number }): Promise<ThemeStory> {
  const res = await fetch(`${apiBase.replace(/\/$/, '')}/api/generate-hero-story`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      theme: { label: theme.label, heroTitle: theme.heroTitle, powerLine: theme.powerLine, setting: theme.setting, beats: theme.beats },
      gender: opts.gender, age: opts.age, pages: Math.min(12, opts.pages || 12),
      // The person's cinematic key moments (src/data/heroPromptSpecs).
      keyMoments: keyMomentsFor(theme.id, Math.min(12, opts.pages || 12)),
      writerNote: heroPromptSpecFor(theme.id)?.writerNote,
    }),
  });
  const data = await res.json().catch(() => null) as { story?: Omit<ThemeStory, 'themeId' | 'heroTitle' | 'powerLine' | 'defaultSuitColours'> } | null;
  if (!res.ok || !data?.story?.pages?.length) throw new Error(`story writer failed (${res.status})`);
  const s = data.story;
  const story: ThemeStory = {
    themeId: theme.id,
    source: 'writer',
    heroTitle: theme.heroTitle,
    powerLine: theme.powerLine,
    defaultSuitColours: theme.suitColours,
    title: s.title,
    subtitle: s.subtitle || `A ${theme.label} Adventure`,
    villain: s.villain || undefined,
    cast: (s.cast || []).filter(Boolean),
    cover: s.cover,
    back: s.back,
    pages: s.pages.slice(0, 12),
  };
  // Reject a story that repeats itself or loses the hero (the caller then
  // retries or uses a checked hand-written story).
  const bad = checkThemeStory(story, { minWords: 50, maxWords: 220 }).filter((i) => /repeated|repeats|never names|incomplete|pages \(/.test(i.problem));
  if (bad.length) throw new Error(`story failed quality checks: ${qcSummary(bad)}`);
  return story;
}

const GENERIC: Record<string, { heading: string; text: string; dialogue: string; acting: string; outfit: PictureOutfit }> = {
  learn: { heading: 'Learning the Power', outfit: 'suit', text: 'Powers do not come with instructions. At sunrise {name} practised in an empty field: too fast, too slow, wobbling, tumbling into the grass and laughing every time. Little by little the power began to listen, the way a new friend learns your name. By the time the sun was high, the power was ready: {name} {power}. It felt wonderful, and a little bit scary. Because a power like this was not a toy. Somewhere, someday soon, somebody was going to need it.', dialogue: '"Okay... one more try. I can do this!"', acting: 'determined concentration with a playful edge: biting the lower lip, eyes narrowed, a small grin escaping' },
  small: { heading: 'The First Small Rescue', outfit: 'suit', text: 'The first rescue was a small one: a kitten stuck high in a tree, crying for its family. Nobody else could reach it. {name} took a deep breath, used the new power very, very gently, and carried the trembling kitten down. The little girl who owned it hugged it so tightly that it squeaked. "Thank you!" she said, and stared at the suit with enormous eyes. {name} felt something warm and bright that had nothing to do with the power. Helping, it turned out, was the best feeling in the world.', dialogue: '"Here you go. Hold him close, he was very brave."', acting: 'gentle and proud: a soft warm smile, kind eyes looking at the little girl' },
  doubt: { heading: 'When It Felt Too Big', outfit: 'suit', text: 'For a moment, it was all too much. {name} stopped, breathing hard, and looked at how big the problem had become. Maybe a kid could not fix something this huge. Maybe somebody stronger should do it. Then {name} saw the faces of the people waiting, a grandmother holding a small child, a family pressed together, all looking up with hope. {name} remembered the first rescue, and the kitten, and the warm bright feeling. Heroes are not people who never feel afraid. Heroes are people who help anyway.', dialogue: '"I am scared. But I am not giving up."', acting: 'frightened then resolved: wide worried eyes, a deep breath, the jaw setting with new courage; not smiling' },
  home: { heading: 'The Hero Next Door', outfit: 'everyday', text: 'That night, back home in everyday clothes, {name} sat by the window and looked up at the stars. Nobody at school would ever guess. Tomorrow there would be homework, and breakfast, and a lost shoe to find. But deep inside, the power hummed softly, like a heartbeat, ready for the next time someone needed help. {name} smiled. Being a hero was never really about the suit. It was about a kind heart that always shows up.', dialogue: '"Whenever someone needs help... I will be there."', acting: 'quiet contentment: a soft sleepy smile, peaceful eyes looking up at the sky' },
};

/** Backup 12-page story from a theme outline (used if the writer fails). */
export function outlineThemeStory(theme: HeroTheme): ThemeStory {
  const [o1, o2, o3, ...mission] = theme.beats;
  // Each outline role gets its own follow-on text, so no paragraph is
  // ever repeated across chapters (the Rithvik book printed one filler
  // paragraph five times).
  const ROLE: Record<string, string> = {
    alarm: '{name} saw it first, and their heart jumped. People stopped and stared, not sure what to do. There was no time to wait for somebody else to help. {name} took one deep breath and ran toward the trouble, not away from it.',
    action: '{name} moved fast but stayed calm, using the power exactly the way they had practised. Every muscle worked hard. People watched with wide eyes as the little hero stood right in the middle of the danger and did not back away.',
    rescue: 'One by one, people reached safety. Parents carried babies, neighbours held hands and helpers guided everyone the right way. {name} kept going, cheering them on, until the very last person was safe.',
    danger: 'Then things got even worse. The danger grew bigger and closer, and for a second {name} felt the power wobble. But stopping was not an option. Too many people were counting on one brave kid.',
    climax: '{name} gathered every bit of strength and courage they had. The glow of the power grew brighter and brighter. With one last mighty effort, {name} did the thing nobody thought was possible, and everyone who had been watching gasped and then cheered.',
    aftermath: 'When it was all over, people came out to say thank you. Some laughed, some cried happy tears, and the children could not stop waving. {name} felt tired, proud and happy all at once.',
    other: '{name} kept their eyes on the people who needed help and did not give up. Step by step, the plan began to work.',
  };
  const roleOf = (head: string): string => {
    const h = head.toLowerCase();
    if (/alarm/.test(h)) return 'alarm';
    if (/climax/.test(h)) return 'climax';
    if (/aftermath/.test(h)) return 'aftermath';
    if (/danger/.test(h)) return 'danger';
    if (/rescue|guide|hospital|save|landing|evacuation/.test(h)) return 'rescue';
    if (/action|plan|chase|flight|warning|help/.test(h)) return 'action';
    return 'other';
  };
  const HEADING: Record<string, string> = { alarm: 'Trouble Begins', action: 'The Hero Steps In', rescue: 'Everyone to Safety', danger: 'Bigger Than Ever', climax: 'The Final Stand', aftermath: 'Thank You, Hero', other: 'The Mission' };
  const fromBeat = (beat: string, _i: number, outfit: PictureOutfit): ThemeStoryPage => {
    const [head, ...rest] = beat.split(':');
    const body = rest.join(':').trim() || beat;
    const sentence = body.charAt(0).toUpperCase() + body.slice(1);
    const role = roleOf(head);
    return {
      heading: HEADING[role],
      narration: `${sentence} ${ROLE[role]}`,
      dialogue: role === 'aftermath' ? '"We did it together!"' : role === 'climax' ? '"Now! I can do this!"' : role === 'alarm' ? '"Something is wrong. I have to help!"' : '"Stay calm, everyone. I am here to help."',
      wide: { outfit, scene: `${body.replace(/\.$/, '')}, ${theme.setting} around them, {name} clearly at the centre of the action`, acting: role === 'aftermath' ? 'joyful and proud, a huge beaming smile' : 'brave and focused, body ready for action', camera: 'cinematic wide shot', light: 'dramatic film lighting' },
      close: { outfit, scene: `{name} in the middle of this moment: ${body}`, acting: role === 'aftermath' ? 'joyful and proud, a huge beaming smile' : 'determined and caring, brows drawn together, eyes fixed on the people who need help', camera: 'emotional close-up', light: 'cinematic light matching the scene' },
    };
  };
  const generic = (k: keyof typeof GENERIC): ThemeStoryPage => {
    const g = GENERIC[k];
    const text = g.text.replace('{power}', theme.powerLine);
    return {
      heading: g.heading, narration: text, dialogue: g.dialogue,
      wide: { outfit: g.outfit, scene: `${g.heading}: ${text.split('. ')[0]}, in ${theme.setting}`, acting: g.acting, camera: 'cinematic wide shot', light: 'warm cinematic light' },
      close: { outfit: g.outfit, scene: `{name} close-up during "${g.heading}"`, acting: g.acting, camera: 'emotional close-up', light: 'soft cinematic light on the face' },
    };
  };
  const ORIGIN_TEXT = [
    '{name} did not know it yet, but this ordinary day was about to become the most important day of their life. Helping someone small felt good, the way it always did. Then {name} noticed something strange, a tiny sign that trouble was on its way.',
    'Something wonderful and a little scary was happening. A warm tingle ran through {name}, from the fingertips to the toes. The world seemed to slow down. {name} looked at their hands and wondered what they could do now.',
    'Light swirled around {name} like a whirlwind, and when it faded, a hero suit had appeared: {suit}. {name} looked down in amazement, tried the new power for the very first time and laughed out loud. It worked!',
  ];
  const origin = (beat: string, outfit: PictureOutfit, heading: string, k: number): ThemeStoryPage => {
    const p = fromBeat(beat, 0, outfit);
    const first = beat.split(':').slice(1).join(':').trim().replace(/^./, (c) => c.toUpperCase());
    return { ...p, heading, dialogue: ['"There you go! Good as new."', '"Whoa... what is happening to me?"', '"I... I am a superhero!"'][k], narration: `${first} ${ORIGIN_TEXT[k]}` };
  };
  const m = mission.map((b, i) => fromBeat(b, i, 'suit'));
  // Key cinematic moments from the person's spec on pages 6, 10 and 11.
  const spec = heroPromptSpecFor(theme.id);
  if (spec) {
    [0, 3, 4].forEach((mi, bi) => {
      const beat = effectiveBeat(spec.beats[bi]);
      if (!m[mi]) return;
      m[mi] = { ...m[mi], heading: beat.title, wide: { ...m[mi].wide, scene: adaptSpecText(beat.scene, 'their chosen colours', '{name} in the hero suit') } };
    });
  }
  const pages: ThemeStoryPage[] = [
    origin(o1, 'everyday', 'An Ordinary Day', 0),
    origin(o2, 'everyday', 'The Gift', 1),
    origin(o3, 'transforming', 'The Transformation', 2),
    generic('learn'), generic('small'),
    m[0], m[1], m[2], generic('doubt'), m[3], m[4],
    generic('home'),
  ].slice(0, 12);
  return {
    themeId: theme.id, source: 'outline', heroTitle: theme.heroTitle, powerLine: theme.powerLine, defaultSuitColours: theme.suitColours,
    title: `{name}: ${theme.heroTitle.replace(/^the /, 'The ')}`, subtitle: `A ${theme.label} Adventure`, cast: [],
    cover: { outfit: 'suit', scene: `{name} as the hero of a movie poster above ${theme.setting}, power glowing`, acting: 'confident heroic look into the lens, a brave half smile', camera: 'hero key-art, low angle', light: 'epic backlight, volumetric rays' },
    back: { outfit: 'suit', scene: `{name} resting peacefully at sunset above ${theme.setting}, everyone safe below`, acting: 'peaceful and proud, soft smile', camera: 'wide calm shot', light: 'warm sunset', blurb: `When trouble comes to ${theme.setting}, one kind kid discovers a power to protect everyone.` },
    pages,
  };
}
