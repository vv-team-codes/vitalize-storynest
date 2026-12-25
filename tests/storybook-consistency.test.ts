import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';
import {
  SUPERHEROES,
  extractCharacterTraits,
  heroBackCoverPrompt,
  heroChapters,
  heroCoverPrompt,
  heroDisplayName,
  heroSafePrompt,
  heroShortParagraph,
  heroStagePrompt,
  heroStoryboardSheetPrompt,
  heroStoryboardSheetSafePrompt,
} from '../src/data/superheroes';
import { characterCropDataUrl, faceCropDataUrl } from '../src/engines/faceCrop';
import { planStoryboardBatches, sliceStoryboardGrid } from '../src/engines/storyboardGrid';
import { buildSuperheroPdf } from '../src/engines/superheroPdf';

const require = createRequire(import.meta.url);

const byId = (id: string) => SUPERHEROES.find((h) => h.id === id)!;

describe('StoryNest storybook face and story consistency improvements', () => {
  it('starts powerless chapters at 0% with cohesive 5-page opening and no skipped power jumps', () => {
    for (const hero of SUPERHEROES) {
      const five = heroChapters(hero, undefined, 5, 'boy');
      expect(five[0].heading).toBe('The Problem');
      expect(five[0].power).toBe(0);
      const p1 = five[0].paragraphs('Lio', heroDisplayName(hero, 'boy'), 'boy').join(' ');
      expect(p1).not.toMatch(/^Then the big rain came/);

      const suitChapter = five[2];
      expect(suitChapter.heading).toBe('The Suit Is Ready');
      const suitText = heroShortParagraph(suitChapter, 'Lio', heroDisplayName(hero, 'boy'), 'boy');
      expect(suitText).not.toContain('fifty percent');
      expect(suitText).not.toContain('ten percent');
    }
  });

  it('uses hero-specific rescue scenes and dry celebration endings without flooded street repetition', () => {
    const spider = heroChapters(byId('spider'), 'spider-bite', 5, 'boy');
    expect(spider[3].scene).toMatch(/spider-web rescue/i);
    expect(spider[4].scene).toMatch(/DRY sunlit town street/i);
    expect(spider[4].scene).toMatch(/NO floodwater/i);

    const aquaman = heroChapters(byId('aquaman'), 'aquaman-rescue', 5, 'boy');
    expect(aquaman[3].scene).toMatch(/aqua wave/i);
    expect(aquaman[3].paragraphs('Lio', 'Aquaman', 'boy')[2]).toMatch(/ocean power/i);

    const capBoy = heroChapters(byId('captain'), 'captain-chosen', 5, 'boy');
    const capGirl = heroChapters(byId('captain'), 'captain-chosen', 5, 'girl');
    expect(capBoy[3].scene).toMatch(/shield/i);
    expect(capGirl[3].scene).toMatch(/star-flight/i);
  });

  it('uses cartoonistic animation style, single-hero rule, and keeps clear sky off story chapters', () => {
    const hero = byId('aquaman');
    const chapters = heroChapters(hero, 'aquaman-rescue', 5, 'boy');
    for (let i = 0; i < chapters.length; i++) {
      for (const prompt of [
        heroStagePrompt(hero, chapters[i], 'boy', i, chapters.length, 'Lio'),
        heroSafePrompt(hero, chapters[i], 'boy', i, chapters.length, 'Lio'),
      ]) {
        expect(prompt).toContain('cartoonistic animation illustration');
        expect(prompt).not.toContain('colourful cartoon style');
        expect(prompt).not.toContain('clear open sky');
        expect(prompt).toContain('SINGLE HERO ONLY');
      }
    }
    const cover = heroCoverPrompt(hero, 'boy');
    const back = heroBackCoverPrompt(hero, 'boy');
    expect(cover).toContain('cartoonistic animation illustration');
    expect(cover).toContain('clear open sky');
    expect(cover).toContain('SINGLE HERO ONLY');
    expect(back).toContain('cartoonistic animation illustration');
    expect(back).toContain('SINGLE HERO ONLY');
  });

  it('extracts physical traits from picture notes without leaking photo clothes or ages', () => {
    const notes =
      'A young boy smiling outdoors. Lio — a 7-year-old boy; skin: warm medium brown; ' +
      'face: round cheeks, thick dark eyebrows, warm brown eyes, gentle smile; ' +
      'hair: short neat black wavy hair; outfit: red collared polo shirt and blue denim overalls; ' +
      'expression: cheerful; SAME character in every scene.';
    const traits = extractCharacterTraits(notes);
    expect(traits).toContain('skin: warm medium brown');
    expect(traits).toContain('face: round cheeks');
    expect(traits).toContain('hair: short neat black wavy hair');
    expect(traits).not.toMatch(/polo|overalls|outfit|year-old/i);

    const prompt = heroStagePrompt(byId('spider'), heroChapters(byId('spider'), 'spider-bite', 5, 'boy')[0], 'boy', 0, 5, 'Lio', notes);
    expect(prompt).toContain('warm medium brown');
    expect(prompt).not.toContain('overalls');
  });

  it('crops uploaded photos tightly and skips face-only crop when FaceDetector sees no prominent face', async () => {
    const prevImage = (globalThis as any).Image;
    const prevDoc = (globalThis as any).document;
    const prevWin = (globalThis as any).window;
    const draws: Array<{ sx: number; sy: number; sw: number; sh: number }> = [];

    (globalThis as any).Image = class {
      naturalWidth = 390;
      naturalHeight = 280;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_v: string) {
        queueMicrotask(() => this.onload && this.onload());
      }
    };
    (globalThis as any).document = {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({
          imageSmoothingEnabled: false,
          imageSmoothingQuality: 'low',
          drawImage: (_img: unknown, sx: number, sy: number, sw: number, sh: number) => {
            draws.push({ sx, sy, sw, sh });
          },
        }),
        toDataURL: () => 'data:image/jpeg;base64,CROPPED',
      }),
    };
    (globalThis as any).window = {};

    try {
      const face = await faceCropDataUrl('data:image/jpeg;base64,SRC');
      expect(face).toBe('data:image/jpeg;base64,CROPPED');
      // Tighter portrait square avoids side bystanders & bottom watermark (on 390x280 -> side 146, x 122).
      expect(draws[0].sw).toBeLessThanOrEqual(160);
      expect(draws[0].sx).toBeGreaterThanOrEqual(110);

      // Without FaceDetector, 'face' mode returns null (never sends flooded scenery), while 'suit' crops upper-centre portrait.
      expect(await characterCropDataUrl('data:image/jpeg;base64,PAGE', 'face')).toBeNull();
      expect(await characterCropDataUrl('data:image/jpeg;base64,PAGE', 'suit')).toBe('data:image/jpeg;base64,CROPPED');
    } finally {
      (globalThis as any).Image = prevImage;
      (globalThis as any).document = prevDoc;
      (globalThis as any).window = prevWin;
    }
  });
});

describe('Master Storyboard Grid (2K) + Auto-Slice + Vision Story Match', () => {
  beforeEach(() => {
    vi.resetModules();
    process.env.OPENROUTER_API_KEY = 'test-key';
  });

  it('plans full zero-empty-cell batches for every page count 5..15', () => {
    for (let storyPages = 5; storyPages <= 15; storyPages++) {
      const batches = planStoryboardBatches(storyPages);
      const flat = batches.flatMap((b) => b.slots);
      expect(flat).toHaveLength(storyPages + 2);
      expect(flat[0].kind).toBe('cover');
      expect(flat.at(-1)?.kind).toBe('back');
      const chapters = flat.filter((s) => s.kind === 'chapter').map((s) => s.chapterIndex);
      expect(chapters).toEqual(Array.from({ length: storyPages }, (_, i) => i));
      for (const b of batches) {
        expect(b.cols * b.rows).toBe(b.slots.length);
      }
    }
    expect(planStoryboardBatches(5).map((b) => `${b.cols}x${b.rows}:${b.resolution}`)).toEqual(['3x2:2K', '1x1:1K']);
    expect(planStoryboardBatches(10).map((b) => `${b.cols}x${b.rows}:${b.resolution}`)).toEqual(['3x2:2K', '3x2:2K']);
  });

  it('storyboard sheet prompts stay under 6000 chars with exact panel & outfit order', () => {
    for (const hero of SUPERHEROES) {
      for (const storyPages of [5, 10]) {
        const chapters = heroChapters(hero, undefined, storyPages, 'boy');
        const batches = planStoryboardBatches(storyPages);
        for (const batch of batches) {
          const p = heroStoryboardSheetPrompt(hero, 'boy', chapters, batch.cols, batch.rows, batch.slots);
          const sp = heroStoryboardSheetSafePrompt(hero, 'boy', chapters, batch.cols, batch.rows, batch.slots);
          expect(p.length).toBeLessThanOrEqual(6000);
          expect(sp.length).toBeLessThanOrEqual(6000);
          expect(p).toContain('NO TEXT');
          if (batch.cols === 3 && batch.rows === 2) {
            expect(p).toContain('3-column by 2-row (6-panel)');
          }
        }
      }
    }
    const spider5 = heroChapters(byId('spider'), 'spider-bite', 5, 'boy');
    const batch1 = planStoryboardBatches(5)[0];
    const prompt5 = heroStoryboardSheetPrompt(byId('spider'), 'boy', spider5, batch1.cols, batch1.rows, batch1.slots);
    expect(prompt5).toContain('Panel 1 (Top-left — FRONT COVER): [HERO SUIT:');
    expect(prompt5).toContain('Panel 2 (Top-middle — "The Problem"): [EVERYDAY CLOTHES ONLY:');
    expect(prompt5).toContain('Panel 4 (Bottom-left — "The Suit Is Ready"): [HERO SUIT:');
  });

  it('slices a 3x2 grid sheet cleanly into 6 panel JPEGs', async () => {
    const prevImage = (globalThis as any).Image;
    const prevDoc = (globalThis as any).document;
    const draws: Array<{ sx: number; sy: number; sw: number; sh: number }> = [];

    (globalThis as any).Image = class {
      naturalWidth = 1200;
      naturalHeight = 900;
      width = 1200;
      height = 900;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_v: string) {
        queueMicrotask(() => this.onload && this.onload());
      }
    };
    (globalThis as any).document = {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({
          imageSmoothingEnabled: false,
          imageSmoothingQuality: 'low',
          drawImage: (_img: unknown, sx: number, sy: number, sw: number, sh: number) => {
            if (sw > 0 && sh > 0 && sw < 1200) draws.push({ sx, sy, sw, sh });
          },
        }),
        toDataURL: () => 'data:image/jpeg;base64,SLICE',
      }),
    };

    try {
      const slices = await sliceStoryboardGrid('data:image/jpeg;base64,SHEET', 3, 2, 6);
      expect(slices).toHaveLength(6);
      expect(draws).toHaveLength(6);
      // Row 1 col 0..2 and Row 2 col 0..2 in reading order.
      expect(draws[0].sx).toBeLessThan(100);
      expect(draws[0].sy).toBeLessThan(100);
      expect(draws[2].sx).toBeGreaterThan(750);
      expect(draws[3].sy).toBeGreaterThan(400);
    } finally {
      (globalThis as any).Image = prevImage;
      (globalThis as any).document = prevDoc;
    }
  });

  it('image API passes 2K resolution for primary OpenRouter sheet requests', async () => {
    const sent: any[] = [];
    (globalThis as any).fetch = vi.fn(async (_url: string, init: any) => {
      sent.push(JSON.parse(init.body));
      return {
        ok: true,
        status: 200,
        json: async () => ({ data: [{ b64_json: 'AAAA', media_type: 'image/jpeg' }] }),
      };
    });
    const handler = require('../api/generate-image-openrouter.js');
    const res: any = { headers: {}, statusCode: 0, body: null };
    res.setHeader = () => {};
    res.status = (c: number) => { res.statusCode = c; return res; };
    res.json = (b: unknown) => { res.body = b; return res; };

    await handler({
      method: 'POST',
      headers: { 'x-forwarded-for': '4.4.4.4' },
      body: {
        prompt: 'Storyboard grid',
        aspect_ratio: '4:3',
        resolution: '2K',
        reference_image: 'data:image/jpeg;base64,REF',
      },
    }, res);
    expect(res.statusCode).toBe(200);
    expect(sent[0].aspect_ratio).toBe('4:3');
    expect(sent[0].resolution).toBe('2K');
  });

  it('story API storyboard_story mode generates vision-matched headings and text', async () => {
    (globalThis as any).fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        choices: [{
          message: {
            content: JSON.stringify({
              pages: [
                { heading: 'The Flooded Town', text: 'Rain poured across our street. I stood in my teal shirt wanting to help.' },
                { heading: 'A Glowing Discovery', text: 'Near the garden tree, a tiny bright spider landed gently on my hand.' },
                { heading: 'The Suit Is Ready', text: 'At my desk at home, I put on my red and blue hero suit for the first time.' },
              ],
              backBlurb: 'From an ordinary boy to a brave hero who never stops helping.',
            }),
          },
        }],
      }),
    }));
    const handler = require('../api/generate-story-groq.js');
    const res: any = { headers: {}, statusCode: 0, body: null };
    res.setHeader = () => {};
    res.status = (c: number) => { res.statusCode = c; return res; };
    res.json = (b: unknown) => { res.body = b; return res; };

    await handler({
      method: 'POST',
      headers: { 'x-forwarded-for': '5.5.5.5' },
      body: {
        action: 'storyboard_story',
        panels: [
          'data:image/jpeg;base64,P1',
          'data:image/jpeg;base64,P2',
          'data:image/jpeg;base64,P3',
        ],
        childName: 'Lio',
        heroName: 'Spider-Man',
        gender: 'boy',
      },
    }, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.pages).toHaveLength(3);
    expect(res.body.pages[0].heading).toBe('The Flooded Town');
    expect(res.body.backBlurb).toContain('brave hero');
  });

  it('PDF builder prints custom storyboard headings, text, and backBlurb when supplied', async () => {
    const JPEG_1PX =
      'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAAQABADAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==';
    const prevImage = (globalThis as any).Image;
    const prevDoc = (globalThis as any).document;
    (globalThis as any).Image = class {
      width = 630;
      height = 840;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_v: string) { queueMicrotask(() => this.onload && this.onload()); }
    };
    (globalThis as any).document = {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({ fillStyle: '', fillRect: () => {}, drawImage: () => {} }),
        toDataURL: () => JPEG_1PX,
      }),
    };
    try {
      const blob = await buildSuperheroPdf(
        byId('spider'),
        'Lio',
        'boy',
        'spider-bite',
        Array(5).fill(JPEG_1PX),
        5,
        undefined,
        { coverImage: JPEG_1PX, backCoverImage: JPEG_1PX },
        {
          chapters: [{ heading: 'Custom Sketch Heading', text: 'Custom matched story prose for panel one.' }, null, null, null, null],
          backBlurb: 'Custom matched adventure summary.',
        },
      );
      const pdfText = Buffer.from(await blob.arrayBuffer()).toString('latin1');
      expect(pdfText).toContain('Custom Sketch Heading');
      expect(pdfText).toContain('Custom matched story prose');
      expect(pdfText).toContain('Custom matched adventure summary.');
    } finally {
      (globalThis as any).Image = prevImage;
      (globalThis as any).document = prevDoc;
    }
  });
});
