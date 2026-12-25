// Cinematic Hero Storybook pipeline (backend / code only, 18 Dec 2026).
// Photo in -> realistic superhero pictures -> HD print PDF out.
//
// Flow (see scripts/hero-storybook.mjs for the runnable version):
//  1. planHeroBook()            story plan (src/data/heroStorybook.ts)
//  2. cover first               the hero "key art" in the suit; it becomes
//                               the SUIT + FACE anchor for every suit page
//  3. page 1 next               everyday-clothes anchor
//  4. all other pages           photo + matching anchor as references
//  5. buildHeroStorybookPdf()   src/engines/heroStorybookPdf.ts
//
// Pictures come from the existing image service in storybook mode
// (POST /api/generate-image-openrouter with storybook:true): direct
// OpenAI gpt-image model, high quality, the child's photo as
// reference 1. No new server code is needed for this pipeline.

import type { HeroBookPage, HeroBookPlan } from '../data/heroStorybook';

/** Hard cap of the image service for storybook prompts. */
export const HERO_PROMPT_CAP = 5800;

export const CINEMA =
  'Ultra-realistic live-action film still from a big-budget family superhero movie. ' +
  'Photorealistic real child actor: real skin texture with natural pores and tiny imperfections, individual hair strands, ' +
  'natural catchlights in the eyes, correct anatomy and hands with five fingers. Shot on a large-format digital cinema camera ' +
  'with anamorphic lenses: cinematic teal-and-amber colour grade, volumetric light, atmospheric depth, subtle film grain, ' +
  'shallow depth of field, rich contrast, sharp focus on the face. ' +
  'NOT a cartoon, NOT 3D animation, NOT Pixar or Disney style, NOT anime, NOT an illustration or painting, ' +
  'no plastic or doll-like skin, no big cartoon eyes.';

/** Cartoon look for the Superhero Movie pictures (user, 25 Dec 2026: "keep cartoon look"). */
export const CARTOON_LOOK =
  'Hand-painted cartoon animation still from a top-quality animated family feature film: rich magical colours, soft painted light, ' +
  'lush detailed background, clean expressive character design, natural child proportions. The cartoon child keeps the real face from the photo, ' +
  'only lightly stylised and instantly recognisable. NOT photorealistic, NOT live action, NOT anime, NOT chibi, not flat or cheap-looking.';
export const CARTOON_NEGATIVE =
  'photorealism, live-action look, anime, chibi, generic cartoon face, extra limbs, distorted hands, duplicate faces, text, watermark, logo, blurry face';

export const SAFETY =
  'Kid-safe heroic tone: nobody is hurt, no blood, no weapons, no villains, danger only from nature. ' +
  'No text, words, letters, numbers, logos, emblems, badges or watermarks anywhere in the picture; the chest light is a plain round light. ' +
  'Printed picture-book composition: main subject clearly framed, the child\'s face large enough to be clearly recognisable even in wide shots, the face is never cropped, nothing important at the very edges.';

const squash = (s: string) => s.replace(/\s+/g, ' ').trim();

export interface HeroPromptContext {
  plan: HeroBookPlan;
  /** Optional one-line description of the child from the photo (hair, eyes, skin). */
  childLook?: string;
  /** How many extra reference images are attached after the photo. */
  anchors: Array<'cover' | 'everyday'>;
}

function identityLock(ctx: HeroPromptContext): string {
  const { plan } = ctx;
  const kid = `${plan.age}-year-old ${plan.gender}`;
  const anchorNotes = ctx.anchors.map((a, i) =>
    a === 'cover'
      ? `Reference image ${i + 2} is an approved frame of this same child in the hero suit: copy the face AND the suit exactly from it.`
      : `Reference image ${i + 2} is an approved frame of this same child in everyday clothes: copy the face and the clothes from it.`,
  ).join(' ');
  return squash(
    `IDENTITY LOCK (highest priority): reference image 1 is the real uploaded photo of ${plan.childName}, a ${kid}. ` +
    `The child in this frame IS exactly that child, not a look-alike: same face shape, same eyes (shape, colour, spacing), eyebrows, nose, lips, smile and teeth, ears, ` +
    `skin tone, hairline, hair colour, length and texture, at exactly the same age and body size as in the photo. ` +
    `The family must recognise the child instantly from any angle (front, three-quarter, profile). Do not beautify, age up, slim down, ` +
    `change ethnicity or turn the child into a generic model. Copy the facial FEATURES, not the expression: the smile in the photo is only for identity, the expression must follow the PERFORMANCE note. ${ctx.childLook ? `Child details from the photo: ${squash(ctx.childLook)}. ` : ''}${anchorNotes}`,
  );
}

function wardrobe(plan: HeroBookPlan, phase: HeroBookPage['outfit']): string {
  if (phase === 'everyday') {
    return 'Wardrobe: the same everyday clothes the child wears in reference photo 1 (same colours and style); no costume, no cape, no suit.';
  }
  if (phase === 'transforming') {
    return `Wardrobe: mid-transformation; ribbons of teal light are forming the hero suit over the everyday clothes from the photo. The finished suit will be: ${plan.suit}.`;
  }
  return `Wardrobe: the hero suit, identical in every suit frame: ${plan.suit}. The face is fully uncovered: no mask, no helmet, no visor.`;
}

function frame(parts: { scene: string; acting: string; camera: string; light: string }, world?: string): string {
  return squash([
    `SCENE: ${parts.scene}.`,
    world ? `WORLD: ${world}.` : '',
    `PERFORMANCE (the emotional heart of this frame): ${parts.acting}. The expression must be genuine and natural, clearly readable, matching the moment; eyes alive and looking where the action is; never a blank stare or a frozen stock smile.`,
    `CAMERA: ${parts.camera}.`,
    `LIGHT: ${parts.light}.`,
  ].filter(Boolean).join(' '));
}

function cap(prompt: string): string {
  return prompt.length <= HERO_PROMPT_CAP ? prompt : prompt.slice(0, HERO_PROMPT_CAP - 1).replace(/\s+\S*$/, '') + '.';
}

export function heroPagePrompt(page: HeroBookPage, ctx: HeroPromptContext): string {
  const world = page.act === 'mission' ? ctx.plan.missionLook : undefined;
  return cap([
    CINEMA,
    identityLock(ctx),
    wardrobe(ctx.plan, page.outfit),
    frame(page, world),
    SAFETY,
  ].join(' '));
}

export function heroCoverPrompt(ctx: HeroPromptContext, which: 'cover' | 'back'): string {
  const parts = which === 'cover' ? ctx.plan.cover : ctx.plan.back;
  return cap([
    CINEMA,
    identityLock(ctx),
    wardrobe(ctx.plan, 'suit'),
    frame(parts),
    SAFETY,
  ].join(' '));
}

// ---- Orchestration ------------------------------------------------

export type HeroSlot = 'cover' | 'back' | `page-${number}`;

export interface HeroImageJob {
  slot: HeroSlot;
  prompt: string;
  anchors: Array<'cover' | 'everyday'>;
}

/** Generator injected by the caller: returns a JPEG/PNG data URL. */
export type HeroImageGenerator = (req: {
  slot: string;
  /** Per-picture shape; defaults to the generator's setting (16:9). */
  aspectRatio?: string;
  prompt: string;
  photo: string;
  extraReferences: string[];
}) => Promise<string>;

/** All picture jobs in generation order, with their anchors. */
export function heroImageJobs(plan: HeroBookPlan, childLook?: string): HeroImageJob[] {
  const jobFor = (slot: HeroSlot, anchors: Array<'cover' | 'everyday'>, build: (c: HeroPromptContext) => string): HeroImageJob => ({
    slot, anchors, prompt: build({ plan, childLook, anchors }),
  });
  const jobs: HeroImageJob[] = [
    jobFor('cover', [], (c) => heroCoverPrompt(c, 'cover')),
    jobFor('page-1', [], (c) => heroPagePrompt(plan.pages[0], c)),
  ];
  for (const page of plan.pages.slice(1)) {
    const anchors: Array<'cover' | 'everyday'> =
      page.outfit === 'everyday' ? ['everyday'] : page.outfit === 'transforming' ? ['everyday', 'cover'] : ['cover'];
    jobs.push(jobFor(`page-${page.number}`, anchors, (c) => heroPagePrompt(page, c)));
  }
  jobs.push(jobFor('back', ['cover'], (c) => heroCoverPrompt(c, 'back')));
  return jobs;
}

/** Calmer wording for a retry after a safety refusal. */
export function softenHeroPrompt(prompt: string): string {
  const swaps: Array<[RegExp, string]> = [
    [/teeth (gritted|clenched)|gritted teeth|clenched teeth/gi, 'focused look'],
    [/\b(trembling|straining|strain|strained|squeezed half shut|veins of glowing light along the arms)\b/gi, 'steady'],
    [/\b(scared|frightened|terrified|crying|panic\w*)\b/gi, 'calm'],
    [/\b(danger|dangerous|disaster|crash\w*|collapse\w*|crack\w*|stranded|trapped|stuck)\b/gi, 'tricky'],
    [/\b(blazing|fierce|battle-cry|shout\w*)\b/gi, 'bright'],
    [/\b(storm|flood) wave\b/gi, 'big wave'],
  ];
  let out = prompt;
  for (const [re, to] of swaps) out = out.replace(re, to);
  return out + ' Gentle, wholesome family-film moment; everyone is calm, safe and smiling nearby.';
}

export interface HeroRunResult {
  images: Partial<Record<HeroSlot, string>>;
  failures: Array<{ slot: HeroSlot; error: string }>;
}

/** Run every job: anchors first, then the rest with limited concurrency. */
export async function generateHeroBookImages(args: {
  plan: HeroBookPlan;
  photo: string;
  generate: HeroImageGenerator;
  childLook?: string;
  concurrency?: number;
  onProgress?: (slot: HeroSlot, ok: boolean, error?: string) => void;
}): Promise<HeroRunResult> {
  const jobs = heroImageJobs(args.plan, args.childLook);
  const images: HeroRunResult['images'] = {};
  const failures: HeroRunResult['failures'] = [];
  const run = async (job: HeroImageJob) => {
    const extraReferences = job.anchors
      .map((a) => (a === 'cover' ? images.cover : images['page-1']))
      .filter((x): x is string => typeof x === 'string');
    try {
      try {
        images[job.slot] = await args.generate({ slot: job.slot, prompt: job.prompt, photo: args.photo, extraReferences });
      } catch (e) {
        // A safety refusal is usually triggered by intense wording
        // around a child in danger: retry once with a calmer prompt.
        if (!/refus|safety/i.test(e instanceof Error ? e.message : String(e))) throw e;
        images[job.slot] = await args.generate({ slot: job.slot, prompt: softenHeroPrompt(job.prompt), photo: args.photo, extraReferences });
      }
      args.onProgress?.(job.slot, true);
    } catch (e) {
      const error = e instanceof Error ? e.message : String(e);
      failures.push({ slot: job.slot, error });
      args.onProgress?.(job.slot, false, error);
    }
  };
  // Anchors first (cover = suit anchor, page 1 = everyday anchor).
  await Promise.all(jobs.slice(0, 2).map(run));
  const rest = jobs.slice(2);
  const limit = Math.max(1, args.concurrency ?? 3);
  let next = 0;
  await Promise.all(Array.from({ length: limit }, async (_, w) => {
    await new Promise((r) => setTimeout(r, w * 3500)); // service wants >=3 s between calls
    while (next < rest.length) await run(rest[next++]);
  }));
  return { images, failures };
}

/** Default generator: the live image service in storybook mode,
 * retrying busy/limit answers with backoff (never on refusals). */
/** The picture service drops references over 1.4 MB, which would lose the face and suit. */
async function smallReference(img: string): Promise<string> {
  if (img.length <= 1300000) return img;
  const { downscaleDataUrl } = await import('./realImage');
  return downscaleDataUrl(img, 1280).catch(() => img);
}

export function imageServiceGenerator(apiBase: string, opts: { attempts?: number; aspectRatio?: string } = {}): HeroImageGenerator {
  const url = `${apiBase.replace(/\/$/, '')}/api/generate-image-openrouter`;
  const attempts = opts.attempts ?? 4;
  return async ({ slot, prompt, photo, extraReferences, aspectRatio }) => {
    const requestId = `herobook-${slot}-${Date.now().toString(36)}`;
    let last = '';
    for (let a = 0; a < attempts; a++) {
      if (a) await new Promise((r) => setTimeout(r, [0, 5000, 15000, 30000][a] ?? 30000));
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt,
            aspect_ratio: aspectRatio || opts.aspectRatio || '16:9',
            storybook: true,
            request_id: requestId,
            reference_image: photo,
            extra_references: await Promise.all(extraReferences.slice(0, 3).map(smallReference)),
          }),
        });
        const data = await res.json().catch(() => null) as { image?: string; error?: string; reason?: string; tried?: unknown } | null;
        if (res.ok && data && typeof data.image === 'string') return data.image;
        last = `${res.status} ${data?.error || ''} ${data?.reason || ''}`.trim();
        if (res.status === 422 || res.status === 400 || res.status === 402 || res.status === 503) break;
      } catch (e) {
        last = e instanceof Error ? e.message : String(e);
      }
    }
    throw new Error(`image failed for ${slot}: ${last}`);
  };
}
