import { describe, expect, it } from 'vitest';
import { HERO_BOOK_MISSIONS, planHeroBook } from '../src/data/heroStorybook';
import { HERO_PROMPT_CAP, heroImageJobs } from '../src/engines/heroStorybookPipeline';
import { buildHeroStorybookPdf, jpegFromBytes } from '../src/engines/heroStorybookPdf';

// Smallest valid baseline JPEG header with an SOF0 (8x6) segment.
const tinyJpeg = (w: number, h: number) => new Uint8Array([
  0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, (h >> 8) & 255, h & 255, (w >> 8) & 255, w & 255, 0x03,
  1, 0x11, 0, 2, 0x11, 0, 3, 0x11, 0, 0xff, 0xd9,
]);

describe('cinematic hero storybook', () => {
  it('plans 12 story pages for every mission, suit only after the transformation', () => {
    for (const m of HERO_BOOK_MISSIONS) {
      const plan = planHeroBook({ childName: 'Aarav', missionId: m.id });
      expect(plan.pages).toHaveLength(12);
      expect(plan.pages.slice(0, 2).every((p) => p.outfit === 'everyday')).toBe(true);
      expect(plan.pages[2].outfit).toBe('transforming');
      expect(plan.pages.slice(3, 11).every((p) => p.outfit === 'suit')).toBe(true);
      expect(plan.pages[11].outfit).toBe('everyday');
      for (const p of plan.pages) {
        expect(p.acting.length).toBeGreaterThan(40);
        expect(p.narration).not.toContain('{name}');
      }
    }
  });

  it('uses an original suit by default and flags a licensed suit', () => {
    expect(planHeroBook({ childName: 'Mia' }).suitIsOriginal).toBe(true);
    const iron = planHeroBook({ childName: 'Mia', gender: 'girl', suitHeroId: 'iron' });
    expect(iron.suitIsOriginal).toBe(false);
    expect(iron.suit).toContain('red-gold');
  });

  it('keeps every prompt under the service cap with identity, acting and anchors', () => {
    const plan = planHeroBook({ childName: 'Aarav', missionId: 'volcano' });
    const jobs = heroImageJobs(plan, 'hair: short wavy black');
    expect(jobs.map((j) => j.slot)).toEqual(['cover', ...plan.pages.map((p) => `page-${p.number}`), 'back']);
    for (const j of jobs) {
      expect(j.prompt.length).toBeLessThanOrEqual(HERO_PROMPT_CAP);
      expect(j.prompt).toContain('IDENTITY LOCK');
      expect(j.prompt).toContain('PERFORMANCE');
      expect(j.prompt).toMatch(/NOT a cartoon/);
    }
    expect(jobs.find((j) => j.slot === 'page-6')!.anchors).toEqual(['cover']);
    expect(jobs.find((j) => j.slot === 'page-12')!.anchors).toEqual(['everyday']);
  });

  it('reads JPEG size and builds a 15-page PDF (cover, meet the hero, 12 story, back)', async () => {
    const img = jpegFromBytes(tinyJpeg(1536, 1024));
    expect([img.width, img.height]).toEqual([1536, 1024]);
    const plan = planHeroBook({ childName: 'Aarav' });
    const pdf = buildHeroStorybookPdf(plan, { photo: img, cover: img, back: img, pages: plan.pages.map(() => img) });
    const text = new TextDecoder('latin1').decode(new Uint8Array(await pdf.arrayBuffer()));
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).toContain('/Count 15');
    expect(text).toContain('MediaBox [0 0 720 648]');
  });
});

import { BLACKOUT_STORY } from '../src/data/heroThemeStories';
import { prepareThemeBook, themeImageJobs } from '../src/engines/heroThemeBook';
import { buildThemeBookPdf } from '../src/engines/heroThemePdf';

describe('themed hero storybook (2 pictures per page)', () => {
  it('fills name and colours, 26 jobs, prompts under the cap', () => {
    const book = prepareThemeBook(BLACKOUT_STORY, { childName: 'Mia', gender: 'girl', age: 9, suitColours: 'red and gold' });
    expect(book.story.pages).toHaveLength(12);
    expect(book.suit).toContain('red and gold');
    expect(book.story.pages[2].narration).toContain('a sleek hero suit of red and gold');
    expect(JSON.stringify(book.story)).not.toMatch(/\{name\}|\{suit\}/);
    const jobs = themeImageJobs(book);
    expect(jobs).toHaveLength(26);
    expect(jobs.filter((j) => j.aspectRatio === '1:1')).toHaveLength(12);
    for (const j of jobs) {
      expect(j.prompt.length).toBeLessThanOrEqual(HERO_PROMPT_CAP);
      expect(j.prompt).toContain('not the expression');
    }
  });

  it('builds a 15-page letter PDF', async () => {
    const img = jpegFromBytes(tinyJpeg(1536, 1024));
    const sq = jpegFromBytes(tinyJpeg(1024, 1024));
    const book = prepareThemeBook(BLACKOUT_STORY, { childName: 'Mia' });
    const pdf = buildThemeBookPdf(book, { photo: sq, cover: img, back: img, pages: book.story.pages.map(() => ({ wide: img, close: sq })) });
    const text = new TextDecoder('latin1').decode(new Uint8Array(await pdf.arrayBuffer()));
    expect(text).toContain('/Count 15');
    expect(text).toContain('MediaBox [0 0 612 792]');
  });
});

describe('outline backup story', () => {
  it('gives every theme a 12-page story with two pictures per page', async () => {
    const { HERO_THEMES } = await import('../src/data/heroThemes');
    const { outlineThemeStory } = await import('../src/engines/heroThemeBook');
    for (const theme of HERO_THEMES) {
      const s = outlineThemeStory(theme);
      expect(s.pages.length).toBe(12);
      for (const p of s.pages) {
        expect(p.narration.length).toBeGreaterThan(40);
        expect(p.wide.scene && p.close.scene).toBeTruthy();
      }
    }
  });
});

describe('Superhero Storybook in My Creations', () => {
  it('saves story + pictures, draft until every picture is there', async () => {
    const { findHeroTheme } = await import('../src/data/heroThemes');
    const { outlineThemeStory, prepareThemeBook, themeImageJobs } = await import('../src/engines/heroThemeBook');
    const { buildHeroThemeProject } = await import('../src/engines/heroThemeProject');
    const theme = findHeroTheme('wildfire')!;
    const story = outlineThemeStory(theme);
    const base = { themeId: theme.id, themeLabel: theme.label, childName: 'Aarav', gender: 'boy' as const, age: 8, story, id: 'x', photo: 'data:image/jpeg;base64,AA', createdAt: 'a', updatedAt: 'b' };
    const draft = buildHeroThemeProject({ ...base, images: { cover: 'c', 'p01-wide': 'w' } });
    expect(draft.status).toBe('draft');
    expect(draft.type).toBe('book');
    expect(draft.heroTheme?.story.pages.length).toBe(12);
    expect(draft.pages?.length).toBe(1);
    const all = Object.fromEntries(themeImageJobs(prepareThemeBook(story, { childName: 'Aarav' })).map((j) => [j.slot, 'img']));
    const done = buildHeroThemeProject({ ...base, images: all });
    expect(done.status).toBe('completed');
    expect(done.pages?.length).toBe(12);
    expect(done.title).toContain('Aarav');
  });
});

describe('cinematic prompt specs (the person, 19 Dec 2026)', () => {
  it('every theme has a spec, and pictures follow it in the chosen suit colours', async () => {
    const { HERO_THEMES } = await import('../src/data/heroThemes');
    const { HERO_PROMPT_SPECS } = await import('../src/data/heroPromptSpecs');
    const { outlineThemeStory, prepareThemeBook, themeImageJobs } = await import('../src/engines/heroThemeBook');
    const { keyMomentsFor, effectiveBeat } = await import('../src/engines/heroPromptSpec');
    const { HERO_PROMPT_CAP } = await import('../src/engines/heroStorybookPipeline');
    for (const theme of HERO_THEMES) {
      const spec = HERO_PROMPT_SPECS[theme.id];
      expect(spec?.beats.length).toBe(3);
      const book = prepareThemeBook(outlineThemeStory(theme), { childName: 'Varnika', gender: 'girl', age: 7, suitColours: 'teal and silver' });
      const jobs = themeImageJobs(book);
      for (const j of jobs) {
        expect(j.prompt.length).toBeLessThanOrEqual(HERO_PROMPT_CAP);
        expect(j.prompt).toContain('AVOID:');
        expect(j.prompt).toContain(spec.style.slice(0, 40));
        expect(j.prompt).not.toMatch(/red-and-gold|gold-and-red|gold (chestplate|armor|gauntlets?)\b/i);
      }
      // Crisis, climax and resolution land on pages 6, 10 and 11.
      expect(jobs.find((j) => j.slot === 'p06-wide')!.prompt).toContain(effectiveBeat(spec.beats[0]).camera.slice(0, 30));
      expect(jobs.find((j) => j.slot === 'p10-wide')!.prompt).toContain(effectiveBeat(spec.beats[1]).camera.slice(0, 30));
      expect(jobs.find((j) => j.slot === 'p11-wide')!.prompt).toContain(effectiveBeat(spec.beats[2]).camera.slice(0, 30));
      expect(keyMomentsFor(theme.id).map((k) => k.page)).toEqual([6, 10, 11]);
      if (['plane', 'tsunami', 'storm'].includes(theme.id)) {
        expect(spec.writerNote).toBeTruthy();
        expect(jobs.find((j) => j.slot === 'p06-wide')!.prompt).not.toMatch(/plunges|tear diagonally|sprints powerfully down/i);
      }
    }
  });
});
