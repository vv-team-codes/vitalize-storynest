// Master prompt regression tests (16 Dec 2026): story-first,
// exactly N chapters, photo-primary reference order, short
// face-first prompts, no silent model downgrade, saved-page
// version invalidation, QC remake cap, cover-first order.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  QC_MAX_REMAKES,
  STORYBOOK_ENGINE_VERSION,
  buildCharacterProfile,
  buildShortImagePrompt,
  buildStoryBible,
  generationOrder,
  nearestSameOutfitPage,
  orderedExtraReferences,
  qcDecision,
  savedPagesReusable,
  validateStoryBible,
  type ChapterSeed,
} from '../src/data/storybookEngine';
import { SUPERHEROES, heroChapters, heroCoverPrompt, heroProp, heroStagePrompt } from '../src/data/superheroes';
import { DREAM_JOBS, dreamChapters, dreamChapterPrompt } from '../src/data/dreamJobs';
import { cropBoxForFace, largestFace } from '../src/engines/faceCrop';

const seeds = (n: number): ChapterSeed[] =>
  Array.from({ length: n }, (_, i) => ({
    title: `Chapter ${i + 1}`,
    paragraph: `Story paragraph ${i + 1}.`,
    scene: `scene ${i + 1} at place ${i + 1}`,
    location: `place ${i + 1}`,
    outfitState: i < Math.floor(n / 2) ? 'normal clothes' : 'earned suit',
    outfitPhase: i < Math.floor(n / 2) ? 'normal' as const : 'earned' as const,
  }));

const bible = (n: number) => buildStoryBible({
  childName: 'Ram',
  characterType: 'Thor',
  theme: 'kind hero',
  origin: 'thunder-light',
  costumeProgression: 'normal then suit',
  mainConflict: 'flood',
  resolution: 'everyone safe',
  seeds: seeds(n),
});

describe('story-first engine', () => {
  it('exactly N chapters for N story pages, validated before images', () => {
    for (const n of [5, 10, 15]) {
      const b = bible(n);
      expect(b.chapters).toHaveLength(n);
      expect(validateStoryBible(b, n)).toEqual([]);
      expect(b.chapters[0].previousConnection).toBe('story opening');
      expect(b.chapters[n - 1].nextSetup).toBe('story resolution');
      expect(b.chapters[0].scene.action).toBeTruthy();
      expect(b.engineVersion).toBe(STORYBOOK_ENGINE_VERSION);
    }
    expect(validateStoryBible(bible(5), 10)).not.toEqual([]);
  });

  it('real hero + occupation stories validate at 5/10/15', () => {
    const thor = SUPERHEROES.find((h) => h.id === 'thor')!;
    for (const n of [5, 10, 15]) {
      const chapters = heroChapters(thor, undefined, n);
      const b = buildStoryBible({
        childName: 'Ram', characterType: 'Thor', theme: 't', origin: 'o',
        costumeProgression: 'c', mainConflict: 'm', resolution: 'r',
        seeds: chapters.map((c) => ({
          title: c.heading, paragraph: 'p', scene: c.scene, location: c.location,
          outfitState: c.outfit, outfitPhase: c.outfit === 'suit' ? 'earned' as const : 'normal' as const,
        })),
      });
      expect(validateStoryBible(b, n)).toEqual([]);
      const doctor = DREAM_JOBS.find((j) => j.id === 'doctor')!;
      const dc = dreamChapters(doctor, 'study-hard', n);
      const db = buildStoryBible({
        childName: 'Diya', characterType: 'Doctor', theme: 't', origin: 'o',
        costumeProgression: 'c', mainConflict: 'm', resolution: 'r',
        seeds: dc.map((c) => ({
          title: c.heading, paragraph: 'p', scene: c.scene('girl'), location: 'hospital',
          outfitState: c.outfitState, outfitPhase: c.outfit === 'uniform' ? 'earned' as const : 'normal' as const,
        })),
      });
      expect(validateStoryBible(db, n)).toEqual([]);
    }
  });

  it('storyboard order: story validated, then one storyboard image', () => {
    expect(generationOrder(5)).toEqual(['cover', 0, 1, 2, 3, 4, 'back']);
    for (const page of ['src/pages/SuperheroStoryBookPage.tsx', 'src/pages/DreamJobStoryBookPage.tsx']) {
      const src = readFileSync(page, 'utf8');
      expect(src).toContain('storyboardPrompt(');
      expect(src).toContain('validateStoryBible(bible');
      // Story validation happens before the generation loop.
      expect(src.indexOf('validateStoryBible(bible')).toBeLessThan(src.indexOf('storyboardPrompt('));
    }
  });

  it('character profile keeps the photo primary', () => {
    const profile = buildCharacterProfile({
      photo: 'data:image/jpeg;base64,PHOTO',
      gender: 'boy',
      description: 'A 7-year-old boy with short black hair, brown skin and a red polo shirt, gentle smile.',
    });
    expect(profile.originalPhoto).toBe('data:image/jpeg;base64,PHOTO');
    expect(profile.apparentAge).toContain('7');
    expect(profile.hairstyle.toLowerCase()).toContain('hair');
    expect(profile.originalClothing.toLowerCase()).toContain('red');
    expect(profile.faceShape).toContain('reference 1');
  });

  it('reference order: photo primary, then crop, cover, same-outfit', () => {
    expect(orderedExtraReferences({ photo: 'P', faceCrop: 'C', coverAnchor: 'V', sameOutfitPage: 'S' }))
      .toEqual(['C', 'V', 'S']);
    expect(orderedExtraReferences({ photo: 'P', faceCrop: 'P', coverAnchor: 'V' })).toEqual(['V']);
    expect(nearestSameOutfitPage(['a', 'b', 'c'], ['normal', 'normal', 'earned'], 2)).toBeNull();
    expect(nearestSameOutfitPage(['a', 'b', 'c'], ['normal', 'earned', 'earned'], 2)).toBe('b');
  });

  it('short face-first prompts, hero prop named, no heading burn', () => {
    const thor = SUPERHEROES.find((h) => h.id === 'thor')!;
    expect(heroProp(thor)).toContain('hammer');
    const chapters = heroChapters(thor, undefined, 5);
    const suit = chapters.findIndex((c) => c.outfit === 'suit');
    const p = heroStagePrompt(thor, chapters[suit], 'boy', suit, 5, 'Ram');
    expect(p.length).toBeLessThan(1500);
    expect(p.indexOf('exact child')).toBeLessThan(p.indexOf('Scene, happening now'));
    expect(p).toContain('hammer');
    expect(p).not.toContain(chapters[suit].heading);
    expect(p).not.toMatch(/colourful cartoon style|clear open sky in the top quarter/);
    expect(heroCoverPrompt(thor, 'boy')).toContain('hammer');
    const doctor = DREAM_JOBS.find((j) => j.id === 'doctor')!;
    const dp = dreamChapterPrompt(doctor, dreamChapters(doctor, 'study-hard', 5)[0], 0, 5, 'girl', 'Diya');
    expect(dp.length).toBeLessThan(1500);
    expect(buildShortImagePrompt({ scene: 'rain scene', outfit: 'normal' })).not.toContain('clear sky');
  });

  it('saved-page version invalidation + QC remake cap', () => {
    expect(savedPagesReusable(STORYBOOK_ENGINE_VERSION)).toBe(true);
    expect(savedPagesReusable(undefined)).toBe(false);
    expect(savedPagesReusable('old-engine')).toBe(false);
    expect(QC_MAX_REMAKES).toBe(1);
    expect(qcDecision({ facesFound: 1, blank: false, remakesUsed: 0 })).toBe('pass');
    expect(qcDecision({ facesFound: 0, blank: false, remakesUsed: 0 })).toBe('remake');
    expect(qcDecision({ facesFound: 0, blank: false, remakesUsed: 1 })).toBe('accept-with-warning');
    expect(qcDecision({ facesFound: null, blank: false, remakesUsed: 0 })).toBe('accept-with-warning');
    expect(qcDecision({ facesFound: 1, blank: true, remakesUsed: 0 })).toBe('remake');
  });

  it('real face crop box around the largest face', () => {
    const face = largestFace([
      { x: 10, y: 10, width: 40, height: 40 },
      { x: 100, y: 50, width: 90, height: 90 },
    ]);
    expect(face?.width).toBe(90);
    const box = cropBoxForFace(face!, 390, 280);
    expect(box.width).toBe(box.height);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    expect(box.y + box.height).toBeLessThanOrEqual(280);
  });
});

describe('storybook image API strict mode', () => {
  const require = createRequire(import.meta.url);
  const mockRes = () => {
    const r: any = { headers: {}, statusCode: 0, body: undefined };
    r.setHeader = (k: string, v: string) => { r.headers[k] = v; };
    r.status = (c: number) => { r.statusCode = c; return r; };
    r.json = (b: unknown) => { r.body = b; return r; };
    return r;
  };
  beforeEach(() => {
    vi.resetModules();
    process.env.OPENROUTER_API_KEY = 'test-key';
    process.env.OPENAI_API_KEY = 'test-openai'; delete process.env.OPENAI_STORYBOOK_IMAGE_MODEL; delete process.env.OPENAI_IMAGE_MODEL;
    process.env.OPENROUTER_IMAGE_MODEL = 'google/gemini-3.1-flash-lite-image';
  });

  it('storybook uses only the OpenAI image model, surfaces it, idempotent', async () => {
    const calls: any[] = [];
    (globalThis as any).fetch = vi.fn(async (_u: string, init: any) => {
      calls.push(JSON.parse(init.body));
      return { ok: true, status: 200, json: async () => ({ data: [{ b64_json: 'AAAA', media_type: 'image/png' }] }) };
    });
    const handler = require('../api/generate-image-openrouter.js');
    const body = {
      prompt: 'short face-first prompt',
      storybook: true,
      require_reference: true,
      request_id: 'book1-front-cover-0',
      reference_image: 'data:image/jpeg;base64,PHOTO',
      extra_references: ['data:image/jpeg;base64,CROP', 'data:image/jpeg;base64,COVER'],
    };
    const res = mockRes();
    await handler({ method: 'POST', headers: { 'x-forwarded-for': '5.5.5.5' }, url: '/', body }, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.model_used).toBe('gpt-image-2.6-flare');
    expect(calls).toHaveLength(1);
    expect(calls[0].model).toBe('gpt-image-2.6-flare'); // env lite override ignored
    expect(calls[0].images).toHaveLength(3); // photo + crop + cover
    expect(calls[0].images[0].image_url).toContain('PHOTO'); // photo primary
    expect(calls[0].quality).toBe('high');
    expect(calls[0].output_format).toBe('jpeg');
    expect(calls[0].resolution).toBeUndefined(); // Gemini-only param not sent to OpenAI model
    // Same request_id again: same picture, no second paid call.
    const res2 = mockRes();
    await handler({ method: 'POST', headers: { 'x-forwarded-for': '5.5.5.5' }, url: '/', body }, res2);
    expect(res2.body.job_id).toBe(res.body.job_id);
    expect(calls).toHaveLength(1);
  });

  it('storybook failure is honest: no lite fallback, model named', async () => {
    const models: string[] = [];
    (globalThis as any).fetch = vi.fn(async (_u: string, init: any) => {
      models.push(JSON.parse(init.body).model);
      return { ok: false, status: 503, json: async () => ({}) };
    });
    const handler = require('../api/generate-image-openrouter.js');
    const res = mockRes();
    await handler({
      method: 'POST',
      headers: { 'x-forwarded-for': '6.6.6.6' },
      url: '/',
      body: {
        prompt: 'short prompt', storybook: true, require_reference: true,
        request_id: 'book2-chapter-1-0',
        reference_image: 'data:image/jpeg;base64,PHOTO',
      },
    }, res);
    expect(res.statusCode).toBe(502);
    expect(res.body.error).toBe('model-unavailable');
    expect(res.body.model_tried).toBe('gpt-image-2.6-flare');
    expect(models.every((m) => m === 'gpt-image-2.6-flare')).toBe(true);
    expect(models).not.toContain('google/gemini-3.1-flash-lite-image');
  });
});

describe('earlier storyboard-grid work preserved (not the generation path)', () => {
  it('grid planner + sheet prompt still exist; story-first order wins', async () => {
    const { planStoryboardBatches } = await import('../src/engines/storyboardGrid');
    const batches = planStoryboardBatches(5);
    expect(batches.flatMap((b) => b.slots).length).toBe(7); // cover+5+back
    const { heroStoryboardSheetPrompt, SUPERHEROES, heroChapters } = await import('../src/data/superheroes');
    const hero = SUPERHEROES.find((h) => h.id === 'thor')!;
    const sheet = heroStoryboardSheetPrompt(hero, 'boy', heroChapters(hero, undefined, 5), 3, 3, batches[0].slots);
    expect(sheet).toContain('storyboard grid');
    expect(generationOrder(5)[0]).toBe('cover'); // master: story, then cover-first sequential
  });
});
