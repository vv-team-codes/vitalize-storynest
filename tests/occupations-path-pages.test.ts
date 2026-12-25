import { describe, it, expect, beforeAll } from 'vitest';
import {
  CUSTOM_JOB_PATH_ID,
  DREAM_JOBS,
  RANDOM_JOB_PATH_ID,
  customDreamPath,
  dreamBookCostEstimate,
  dreamChapterPrompt,
  dreamChapters,
  dreamFormErrors,
  dreamPathOptions,
  pickRandomDreamPath,
  sanitizeCustomJobPathIdea,
} from '../src/data/dreamJobs';
import { buildDreamJobPdf } from '../src/engines/dreamJobPdf';
import { buildDreamJobProject } from '../src/engines/dreamJobProject';

// Occupations like heroes (user, 16 Dec 2026): job-specific
// "How does the child reach this job?" options + Random idea +
// custom box, one mandatory; typed story pages 5-15 with
// front/back covers mandatory; credits = story + 2 images.

const doctor = DREAM_JOBS.find((j) => j.id === 'doctor')!;
const pilot = DREAM_JOBS.find((j) => j.id === 'pilot')!;

describe('occupation path options are job-specific', () => {
  it('Doctor options fit a doctor journey, Pilot options fit a pilot', () => {
    const doc = dreamPathOptions(doctor);
    const pil = dreamPathOptions(pilot);
    expect(doc).toHaveLength(4);
    expect(doc.map((o) => o.label).join(' ')).toContain('biology');
    expect(doc.map((o) => o.label).join(' ')).toContain('Doctor');
    expect(doc.map((o) => o.hint).join(' ')).toContain('NEET');
    expect(pil.map((o) => o.label).join(' ')).toContain('maths');
    expect(pil.map((o) => o.label).join(' ')).toContain('Pilot');
    expect(doc.map((o) => o.label)).not.toEqual(pil.map((o) => o.label));
  });

  it('every job gets 4 options naming its own study/help/training', () => {
    for (const job of DREAM_JOBS) {
      const opts = dreamPathOptions(job);
      expect(opts).toHaveLength(4);
      const all = opts.map((o) => `${o.label} ${o.hint}`).join(' ');
      expect(all).toContain(job.title);
      expect(all).toContain(job.study.split(',')[0].trim().split(' ')[0]);
    }
  });

  it('Random idea picks one of the chosen job options only', () => {
    for (const job of [doctor, pilot]) {
      const picked = pickRandomDreamPath(job, () => 0.99);
      expect(dreamPathOptions(job).map((o) => o.id)).toContain(picked.id);
    }
    expect(RANDOM_JOB_PATH_ID).toBe('random');
    expect(CUSTOM_JOB_PATH_ID).toBe('custom');
  });

  it('custom idea is sanitised and drives text + scene', () => {
    expect(sanitizeCustomJobPathIdea('  learn   with my grandfather  ')).toBe('learn with my grandfather');
    expect(sanitizeCustomJobPathIdea('use a gun')).toBe('');
    const path = customDreamPath('learn healing from my grandmother');
    expect(path).not.toBeNull();
    const chapters = dreamChapters(doctor, path, 5);
    const step = chapters.find((c) => c.beat === 'path-step')!;
    expect(step.paragraph('Diya', 'girl')).toContain('Learn healing from my grandmother');
    expect(dreamChapterPrompt(doctor, step, 1, 5, 'girl', 'Diya')).toContain('learn healing from my grandmother');
  });
});

describe('occupation chapters: typed pages, arc, outfit continuity', () => {
  it('5 story pages keep dream -> path -> training -> uniform -> giving back', () => {
    const chapters = dreamChapters(doctor, 'kind-mentor', 5);
    expect(chapters.map((c) => c.beat)).toEqual(
      ['dream', 'path-step', 'training', 'uniform-ready', 'giving-back'],
    );
    expect(chapters.map((c) => c.outfit)).toEqual(
      ['normal', 'normal', 'normal', 'uniform', 'uniform'],
    );
    expect(chapters[1].heading).toBe('The Kind Mentor');
    expect(chapters[1].paragraph('Ram', 'boy')).toContain('kind Doctor');
    expect(chapters[1].scene('boy')).toContain('mentor');
  });

  it('every count 5-15: exact length, uniform only after earned, ages rise', () => {
    for (let pages = 5; pages <= 15; pages++) {
      const chapters = dreamChapters(doctor, 'study-hard', pages);
      expect(chapters).toHaveLength(pages);
      const firstUniform = chapters.findIndex((c) => c.outfit === 'uniform');
      expect(firstUniform).toBeGreaterThan(1);
      expect(chapters[firstUniform].beat).toBe('uniform-ready');
      expect(chapters.slice(firstUniform).every((c) => c.outfit === 'uniform')).toBe(true);
      expect(chapters.slice(0, firstUniform).every((c) => c.outfit === 'normal')).toBe(true);
      const ages = chapters.map((c) => c.age);
      expect([...ages].sort((a, b) => a - b)).toEqual(ages);
      expect(chapters[0].beat).toBe('dream');
      expect(chapters.some((c) => c.beat === 'path-step')).toBe(true);
      expect(chapters.some((c) => c.beat === 'training')).toBe(true);
    }
  });

  it('chosen path reflected in story prompts; prompts fit the 6000 cap', () => {
    for (const job of DREAM_JOBS) {
      for (const opt of dreamPathOptions(job)) {
        for (const pages of [5, 10, 15]) {
          const chapters = dreamChapters(job, opt.id, pages);
          chapters.forEach((chapter, i) => {
            const prompt = dreamChapterPrompt(job, chapter, i, pages, 'girl', 'Diya');
            expect(prompt.length).toBeLessThanOrEqual(6000);
            expect(prompt).toContain('Scene, happening now:');
            expect(prompt).toContain('never a generic cartoon face');
          });
          const step = chapters.find((c) => c.beat === 'path-step')!;
          expect(step.paragraph('Diya', 'girl').length).toBeGreaterThan(40);
        }
      }
    }
    const mentor = dreamChapters(doctor, 'kind-mentor', 10);
    const study = dreamChapters(doctor, 'study-hard', 10);
    expect(mentor[2].paragraph('Ram', 'boy')).not.toBe(study[2].paragraph('Ram', 'boy'));
  });

  it('legacy book (no path, 10 pages) keeps exact old stages', () => {
    const chapters = dreamChapters(doctor, null, 10);
    expect(chapters).toHaveLength(10);
    expect(chapters[0].heading).toBe('The Dream Begins');
    expect(chapters[8].heading).toBe('The Dream Come True');
    expect(chapters[9].heading).toBe('Helping Others Dream');
  });
});

describe('occupation form validation + credits', () => {
  const base = { hasPhoto: true, pathChoice: 'study-hard', customIdea: '', childName: 'Ram', storyPages: 5 };
  it('path choice is mandatory, custom idea must be typed', () => {
    expect(dreamFormErrors(base)).toEqual([]);
    expect(dreamFormErrors({ ...base, pathChoice: '' }).join(' ')).toContain('reaches this job');
    expect(dreamFormErrors({ ...base, pathChoice: CUSTOM_JOB_PATH_ID, customIdea: '' }).join(' '))
      .toContain('Type your own idea');
    expect(dreamFormErrors({ ...base, pathChoice: RANDOM_JOB_PATH_ID })).toEqual([]);
  });
  it('story pages must be typed 5-15', () => {
    expect(dreamFormErrors({ ...base, storyPages: 4 }).join(' ')).toContain('5 to 15');
    expect(dreamFormErrors({ ...base, storyPages: 16 }).join(' ')).toContain('5 to 15');
    expect(dreamFormErrors({ ...base, storyPages: 15 })).toEqual([]);
  });
  it('credits = story pages + 2 cover images, Meta estimates', () => {
    expect(dreamBookCostEstimate(5).images).toBe(7);
    expect(dreamBookCostEstimate(5).costUsd).toBeCloseTo(0.06, 3);
    expect(dreamBookCostEstimate(15).images).toBe(17);
    expect(dreamBookCostEstimate(15).costUsd).toBeCloseTo(0.17, 3);
    expect(dreamBookCostEstimate().images).toBe(12);
  });
});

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

describe('occupation PDF + saved project with typed pages and path', () => {
  it('5 story pages = 7-page PDF with own covers and path text', async () => {
    const blob = await buildDreamJobPdf(
      doctor, 'Ram', 'boy', Array(5).fill(JPEG_1PX),
      { coverImage: JPEG_1PX, backCoverImage: JPEG_1PX },
      { storyPages: 5, pathId: 'kind-mentor' },
    );
    const text = Buffer.from(await blob.arrayBuffer()).toString('latin1');
    expect(text).toContain('/Count 7');
    expect(text.match(/\/Subtype \/Image/g)).toHaveLength(7);
    expect(text).toContain('The Kind Mentor');
    expect(text).toContain('Book page 6 of 7');
  });

  it('project saves storyPages + path and completes at typed count', () => {
    const project = buildDreamJobProject({
      id: 'occ-1', job: doctor, childName: 'Ram', gender: 'boy',
      photo: 'data:image/jpeg;base64,photo',
      images: Array(5).fill('data:image/jpeg;base64,page'),
      coverImage: 'data:image/jpeg;base64,front',
      backCoverImage: 'data:image/jpeg;base64,back',
      storyPages: 5, pathId: 'kind-mentor',
      createdAt: '2026-12-16T00:00:00.000Z', updatedAt: '2026-12-16T00:10:00.000Z',
    });
    expect(project.status).toBe('completed');
    expect(project.dreamJob?.storyPages).toBe(5);
    expect(project.dreamJob?.pathId).toBe('kind-mentor');
    expect(project.pages).toHaveLength(5);
    expect(project.pages?.[1].text).toContain('kind Doctor');
  });
});
