import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  SUPERHEROES,
  bookCostEstimate,
  bookImageCount,
  heroBackCoverPrompt,
  heroChapters,
  heroCoverPrompt,
  heroCoverSafePrompt,
  heroPowerOrigins,
  heroSafePrompt,
  heroShortParagraph,
  heroStagePrompt,
  heroCostume,
  heroDisplayName,
} from '../src/data/superheroes';
import {
  DREAM_BOOK_IMAGES,
  DREAM_BOOK_PAGES,
  DREAM_JOBS,
  DREAM_STAGES,
  dreamBackCoverPrompt,
  dreamBookCostEstimate,
  dreamCoverPrompt,
  dreamStagePrompt,
  dreamStoryParagraph,
} from '../src/data/dreamJobs';
import { FACE_FIRST } from '../src/data/storybookEngine';
import { buildSuperheroPdf } from '../src/engines/superheroPdf';
import { buildDreamJobPdf } from '../src/engines/dreamJobPdf';
import { buildSuperheroProject } from '../src/engines/superheroProject';
import { buildDreamJobProject } from '../src/engines/dreamJobProject';

// Regression (16 Dec 2026): cover/back must be their OWN generated
// images (never a repeated chapter picture), dedication/about are
// removed, credits = story + 2 images, and every chapter picture
// must depict exactly its page text with the correct outfit state.

const JPEG_1PX =
  'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAAQABADAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==';

beforeAll(() => {
  (globalThis as any).Image = class {
    width = 630;
    height = 840;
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
      getContext: () => ({ fillStyle: '', fillRect: () => {}, drawImage: () => {} }),
      toDataURL: () => JPEG_1PX,
    }),
  };
});

const imageCount = (buf: Buffer) =>
  (buf.toString('latin1').match(/\/Subtype \/Image/g) || []).length;

describe('credits formula = actual generated images (cover + story + back)', () => {
  it('Marvel/DC: story 5-15 -> images story+2', () => {
    for (let story = 5; story <= 15; story++) {
      expect(bookImageCount(story)).toBe(story + 2);
      const est = bookCostEstimate(story);
      expect(est.images).toBe(story + 2);
      expect(est.totalPages).toBe(story + 2);
      expect(est.costUsd).toBeCloseTo(({5:0.06,10:0.12,15:0.17} as any)[story] ?? (story + 2) * 0.01, 10);
      expect(est.label).toContain('front cover');
      expect(est.label).toContain('back cover');
    }
    expect(bookCostEstimate(5).costUsd.toFixed(2)).toBe('0.06'); // 7 images
  });

  it('Occupations: 10 story + 2 covers = 12 images ≈ $0.12, 12 pages', () => {
    expect(DREAM_BOOK_IMAGES).toBe(12);
    expect(DREAM_BOOK_PAGES).toBe(12);
    const est = dreamBookCostEstimate();
    expect(est.images).toBe(12);
    expect(est.costUsd.toFixed(2)).toBe('0.12');
    expect(est.label).toContain('front cover + 10 story + back cover');
  });
});

describe('hero prompts: text-image match, outfit, self-check, own covers', () => {
  it('every chapter prompt depicts exactly its page text scene', () => {
    for (const hero of SUPERHEROES) {
      for (const story of [5, 10, 15]) {
        const chapters = heroChapters(hero, heroPowerOrigins(hero)[0].id, story);
        chapters.forEach((chapter, i) => {
          for (const gender of ['boy', 'girl'] as const) {
            const prompt = heroStagePrompt(hero, chapter, gender, i, story, 'Ram');
            expect(prompt).toContain('Scene, happening now:');
            expect(prompt).not.toContain(heroShortParagraph(chapter, 'Ram', heroDisplayName(hero, gender), gender)); // page text never embedded (burned-in text, Thor book)
            expect(prompt).toContain(chapter.scene);
            expect(prompt).toContain('same age as the photo');
            expect(prompt).toContain(FACE_FIRST);
            if (chapter.outfit === 'normal') {
              expect(prompt).toContain('No superhero suit');
              expect(prompt).not.toContain(heroCostume(hero, gender));
            } else {
              expect(prompt).toContain(heroCostume(hero, gender));
              expect(prompt).toContain("only this character's own prop");
            }
            const safe = heroSafePrompt(hero, chapter, gender, i, story, 'Ram');
            expect(safe).toContain('Scene, happening now:');
            expect(safe).toContain(FACE_FIRST);
          }
        });
      }
    }
  });

  it('front cover = hero in suit + clear title space; back = different scene', () => {
    for (const hero of SUPERHEROES) {
      const cover = heroCoverPrompt(hero, 'girl');
      const back = heroBackCoverPrompt(hero, 'girl');
      expect(cover).toContain('front cover picture');
      expect(cover).toContain(heroCostume(hero, 'girl'));
      expect(cover).toContain('top third');
      expect(cover).toContain('clear sky in the top third');
      expect(cover).toContain(FACE_FIRST);
      expect(back).toContain('back cover picture');
      expect(back).toContain(heroCostume(hero, 'girl'));
      expect(back).toContain('different from the front cover');
      expect(back).toContain(FACE_FIRST);
      expect(cover).not.toBe(back);
      expect(heroCoverSafePrompt(hero, 'boy', 'cover')).toContain(FACE_FIRST);
      expect(heroCoverSafePrompt(hero, 'boy', 'back')).toContain('different from the front cover');
    }
  });
});

describe('occupation prompts: text-image match, outfit state, own covers', () => {
  it('every stage prompt depicts its scene beat; job outfit only from Dream Job stage', () => {
    for (const job of DREAM_JOBS) {
      DREAM_STAGES.forEach((stage, i) => {
        const prompt = dreamStagePrompt(job, i, 'girl', 'Diya');
        expect(prompt).toContain('Scene, happening now:');
        expect(prompt).not.toContain(dreamStoryParagraph(job, i, 'Diya', 'girl')); // scene only, no page text (burned-in text)
        expect(prompt).toContain('same age as the photo');
        expect(prompt).toContain(FACE_FIRST);
        if (i < 8) expect(prompt).toMatch(/no job uniform|not yet the final job outfit/);
        if (i >= 8) expect(prompt).toContain(job.outfit);
      });
      const cover = dreamCoverPrompt(job, 'boy');
      const back = dreamBackCoverPrompt(job, 'boy');
      expect(cover).toContain('front cover picture');
      expect(cover).toContain(job.outfit);
      expect(cover).toContain('top third');
      expect(back).toContain('back cover picture');
      expect(back).toContain('different from the front cover');
      expect(cover).not.toBe(back);
    }
  });
});

describe('PDFs use own cover images; legacy books still open', () => {
  it('superhero PDF: story+2 pages and story+2 embedded images with covers', async () => {
    const spider = SUPERHEROES.find((h) => h.id === 'spider')!;
    for (const story of [5, 10, 15]) {
      const blob = await buildSuperheroPdf(
        spider, 'Peter', 'boy', 'spider-bite', Array(story).fill(JPEG_1PX), story, undefined,
        { coverImage: JPEG_1PX, backCoverImage: JPEG_1PX },
      );
      const buf = Buffer.from(await blob.arrayBuffer());
      expect(buf.toString('latin1')).toContain(`/Count ${story + 2}`);
      expect(imageCount(buf)).toBe(story + 2);
      expect(buf.toString('latin1')).not.toContain('Dedication');
    }
    // Legacy: no saved covers -> still builds cover+story+back.
    const legacy = await buildSuperheroPdf(spider, 'Peter', 'boy', 'spider-bite', Array(10).fill(JPEG_1PX), 10);
    const legacyBuf = Buffer.from(await legacy.arrayBuffer());
    expect(legacyBuf.toString('latin1')).toContain('/Count 12');
    expect(imageCount(legacyBuf)).toBe(10);
  });

  it('occupation PDF: 12 pages, 12 images with covers; legacy still builds', async () => {
    const doctor = DREAM_JOBS.find((j) => j.id === 'doctor')!;
    const blob = await buildDreamJobPdf(doctor, 'Diya', 'girl', Array(10).fill(JPEG_1PX), {
      coverImage: JPEG_1PX, backCoverImage: JPEG_1PX,
    });
    const buf = Buffer.from(await blob.arrayBuffer());
    expect(buf.toString('latin1')).toContain('/Count 12');
    expect(imageCount(buf)).toBe(12);
    const legacy = await buildDreamJobPdf(doctor, 'Diya', 'girl', Array(10).fill(JPEG_1PX));
    expect(Buffer.from(await legacy.arrayBuffer()).toString('latin1')).toContain('/Count 12');
  });
});

describe('saved projects store cover images; completed needs both covers', () => {
  it('superhero + dream job projects', () => {
    const flash = SUPERHEROES.find((h) => h.id === 'flash')!;
    const base = {
      id: 'h1', hero: flash, childName: 'Ram', gender: 'boy' as const,
      powerPath: 'flash-lightning', storyPages: 5, photo: 'photo',
      images: Array(5).fill('img'), createdAt: '2026-12-16T00:00:00Z', updatedAt: '2026-12-16T00:00:00Z',
    };
    const noCovers = buildSuperheroProject(base);
    expect(noCovers.status).toBe('draft'); // story done, covers missing
    const withCovers = buildSuperheroProject({ ...base, coverImage: 'front', backCoverImage: 'back' });
    expect(withCovers.status).toBe('completed');
    expect(withCovers.superhero?.coverImageDataUrl).toBe('front');
    expect(withCovers.superhero?.backCoverImageDataUrl).toBe('back');

    const doctor = DREAM_JOBS.find((j) => j.id === 'doctor')!;
    const dreamBase = {
      id: 'd1', job: doctor, childName: 'Diya', gender: 'girl' as const, photo: 'photo',
      images: Array(10).fill('img'), createdAt: '2026-12-16T00:00:00Z', updatedAt: '2026-12-16T00:00:00Z',
    };
    expect(buildDreamJobProject(dreamBase).status).toBe('draft');
    const dream = buildDreamJobProject({ ...dreamBase, coverImage: 'front', backCoverImage: 'back' });
    expect(dream.status).toBe('completed');
    expect(dream.dreamJob?.coverImageDataUrl).toBe('front');
    expect(dream.dreamJob?.backCoverImageDataUrl).toBe('back');
  });
});

describe('generation flow requests cover + back (progress includes them)', () => {
  it('both pages create one storyboard (cover + chapters + back panel) first', () => {
    const hero = readFileSync('src/pages/SuperheroStoryBookPage.tsx', 'utf8');
    const dream = readFileSync('src/pages/DreamJobStoryBookPage.tsx', 'utf8');
    for (const src of [hero, dream]) {
      expect(src).toContain('storyboardPlan(');
      expect(src).toContain("kind: 'cover'");
      expect(src).toContain("kind: 'back'");
      expect(src).toContain('Front Cover');
      expect(src).toContain('Back Cover');
      expect(src).toContain('front cover +');
      expect(src).not.toContain("'Dedication'");
      expect(src).not.toContain("'About the Author'");
    }
    expect(hero).toContain('const totalImages = storyPages + 2');
    expect(dream).toContain('const totalImages = PAGES + 2'); // typed story pages + own covers
  });
});
