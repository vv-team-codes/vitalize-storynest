import { describe, expect, it } from 'vitest';
import {
  HYBRID_PLACEHOLDER, STORY_TEMPLATES, briefErrors, buildStoryBrief,
  planHybridChapters, validateHybridChapters,
} from '../src/data/hybridStory';
import { storyboardPdfPages } from '../src/engines/storyboardPdf';
import { storyboardPlan, type StoryboardPanel } from '../src/data/storyboardFlow';
import { readFileSync } from 'node:fs';

const brief = (over: Partial<Parameters<typeof buildStoryBrief>[0]> = {}) =>
  buildStoryBrief({ storyType: 'career', templateId: 'doctor_journey', chapterCount: 10, characterName: 'Ram', ...over });

describe('hybrid templates + custom story', () => {
  it('has all spec templates in 3 categories', () => {
    const labels = STORY_TEMPLATES.map((t) => t.label);
    for (const l of ['Doctor', 'Police Officer', 'IAS Officer', 'IPS Officer', 'Engineer', 'Pilot',
      'Scientist', 'Astronaut', 'Teacher', 'Custom Career', 'Superhero Origin',
      'Discovering Hidden Powers', 'Magical Transformation', 'First Mission',
      'Protecting the City', 'Custom Superhero', 'Magical Kingdom', 'Dragon Adventure',
      'Lost Treasure', 'Secret World', 'Time Travel', 'Custom Fantasy']) {
      expect(labels).toContain(l);
    }
  });

  it('placeholder is the exact spec text', () => {
    expect(HYBRID_PLACEHOLDER).toBe(
      'Describe the story you want to create. Tell us what the character should become, what adventures they should experience, or how the story should end.');
  });

  it('doctor template + custom instructions combine, age grows', () => {
    const b = brief({ customInstructions: 'The hero should become a doctor, include a kind friend, end with an inspiring message.' });
    expect(b.mustInclude).toContain('friend');
    const chapters = planHybridChapters(b);
    expect(chapters).toHaveLength(10);
    expect(chapters[0].age).toBe(8);
    expect(chapters[9].age).toBe(30);
    expect(chapters.some((c) => c.paragraph.includes('friend'))).toBe(true);
    expect(chapters[9].paragraph).toMatch(/inspiring message/);
    expect(validateHybridChapters(chapters, b)).toEqual([]);
  });

  it('superhero origin: costume only after transformation, same age', () => {
    const b = brief({ storyType: 'superhero', templateId: 'superhero_origin', chapterCount: 8 });
    const chapters = planHybridChapters(b);
    expect(chapters[0].outfitPhase).toBe('normal');
    expect(chapters[1].outfitPhase).toBe('normal');
    expect(chapters[chapters.length - 1].outfitPhase).toBe('earned');
    expect(chapters.every((c) => c.age === undefined)).toBe(true);
    expect(validateHybridChapters(chapters, b)).toEqual([]);
  });

  it('fantasy dragon + custom magical forest', () => {
    const b = brief({ storyType: 'fantasy', templateId: 'dragon_adventure', chapterCount: 6,
      customInstructions: 'Include a dragon and a magical forest. Make it funny and adventurous.' });
    expect(b.mustInclude).toEqual(expect.arrayContaining(['dragon', 'magical forest']));
    expect(b.tone).toBe('funny and adventurous');
    const chapters = planHybridChapters(b);
    expect(chapters.some((c) => c.paragraph.includes('dragon'))).toBe(true);
    expect(validateHybridChapters(chapters, b)).toEqual([]);
  });

  it('custom only, no template', () => {
    const b = brief({ storyType: 'custom', templateId: null, chapterCount: 5,
      customInstructions: 'A robot friend and a rainbow boat adventure.' });
    expect(b.templateId).toBeNull();
    expect(briefErrors(b)).toEqual([]);
    expect(planHybridChapters(b)).toHaveLength(5);
  });

  it('template only works; empty custom story is an error', () => {
    expect(briefErrors(brief())).toEqual([]);
    expect(briefErrors(brief({ storyType: 'custom', templateId: null, customInstructions: '' })).length).toBeGreaterThan(0);
  });

  it('full English only: language fixed English, no Tamil script anywhere', () => {
    const b = brief({ chapterCount: 5 });
    expect(b.language).toBe('English');
    const chapters = planHybridChapters(b);
    for (const c of chapters) {
      expect(c.heading + c.paragraph + c.dialogue + c.milestone).not.toMatch(/[\u0B80-\u0BFF]/);
    }
    const page = readFileSync('src/pages/SuperheroStoryBookPage.tsx', 'utf8');
    expect(page).not.toContain('hybridLanguage');
    expect(page).not.toContain('Story language');
    expect(page).not.toMatch(/[\u0B80-\u0BFF]/);
    const hybrid = readFileSync('src/data/hybridStory.ts', 'utf8');
    expect(hybrid).not.toMatch(/[\u0B80-\u0BFF]/);
  });

  it('edited preview chapters validate and keep order in PDF pages', () => {
    const b = brief({ chapterCount: 5 });
    const chapters = planHybridChapters(b).map((c, i) =>
      i === 0 ? { ...c, heading: 'My Edited Title', paragraph: 'Edited paragraph that is long enough to be a real story paragraph for the page.' } : c);
    expect(validateHybridChapters(chapters, b)).toEqual([]);
    const panels: StoryboardPanel[] = [
      { kind: 'cover', banner: 'A', title: 'T', paragraph: 'p', scene: 's', outfit: 'o', footer: 'f' },
      ...chapters.map((c) => ({ kind: 'chapter' as const, banner: 'C', title: c.heading,
        paragraph: c.paragraph, scene: c.scene, outfit: c.outfit, footer: 'f',
        age: c.age, milestone: c.milestone, dialogue: c.dialogue })),
    ];
    const pages = storyboardPdfPages(storyboardPlan(5), 'Ram the Doctor', panels, {
      coverTitleLines: ['RAM'], backHeadingLines: ['THE END'], backBlurb: 'b',
      backTaglines: [], childName: 'Ram', approvedStory: true,
    });
    expect(pages.map((p) => p.kind)).toEqual(
      ['cover', 'dedication', 'chapter', 'chapter', 'chapter', 'chapter', 'chapter', 'about', 'back']);
    expect(pages[2].titleLines[0]).toBe('My Edited Title');
    expect(pages[2].paragraph).toContain('Edited paragraph');
  });

});
