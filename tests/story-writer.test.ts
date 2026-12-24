// Story writer redesign (24 Dec 2026 verdict: "concept failed,
// repeated words, not like a story"). One complete story first,
// split into pages; repetition guard; reader = approved story.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  buildContinuousStory, buildStoryBrief, planHybridChapters,
  storyRepetitionProblems, validateHybridChapters,
} from '../src/data/hybridStory';

const cases = [
  { name: 'Ram Black Panther 15p',
    brief: buildStoryBrief({ storyType: 'superhero', templateId: 'superhero_origin', chapterCount: 15, characterName: 'Ram',
      customInstructions: 'Ram is a chosen protector gaining powers through the heart-shaped herb. One continuous origin adventure with a happy ending.' }),
    hero: { subject: 'Black Panther', world: 'hidden garden', prop: 'silver claws', outfitAfter: 'black panther suit with silver necklace and claws' } },
  { name: 'Thor 15p',
    brief: buildStoryBrief({ storyType: 'superhero', templateId: 'superhero_origin', chapterCount: 15, characterName: 'Ram',
      customInstructions: 'Ram earns the thunder hammer and protects the bridge.' }),
    hero: { subject: 'Thor', world: 'stone bridge', prop: 'a thunder hammer', outfitAfter: 'silver armour, red cape, thunder hammer' } },
  { name: 'Doctor occupation 15p',
    brief: buildStoryBrief({ storyType: 'career', templateId: 'doctor_journey', chapterCount: 15, characterName: 'Diya',
      customInstructions: 'Include a kind friend, end with an inspiring message.' }),
    hero: undefined },
  { name: 'Custom dragon 15p',
    brief: buildStoryBrief({ storyType: 'custom', templateId: null, chapterCount: 15, characterName: 'Arjun',
      customInstructions: 'A dragon friend in a magical forest, a river that lost its shine.' }),
    hero: undefined },
];

describe('one real story, no repeated words', () => {
  for (const { name, brief, hero } of cases) {
    it(`${name}: unique narration, no repeated sentence, guard passes`, () => {
      const chapters = planHybridChapters(brief, 0, hero);
      expect(chapters).toHaveLength(15);
      expect(storyRepetitionProblems(chapters)).toEqual([]);
      expect(validateHybridChapters(chapters, brief)).toEqual([]);
      const paras = chapters.map((c) => c.paragraph);
      expect(new Set(paras).size).toBe(15);
      const sentences = paras.flatMap((p) => p.split(/(?<=[.!?])\s+/).map((x) => x.trim().toLowerCase()));
      expect(new Set(sentences).size).toBe(sentences.length);
      for (const c of chapters) {
        expect(c.paragraph).not.toMatch(/kind, curious child|same story continued|one continuous|happy ending|real superpower|just as requested/i);
        expect(c.dialogue.length).toBeGreaterThan(5);
        expect(c.scene.length).toBeGreaterThan(30);
      }
      // arc: problem before power, transformation, rescue, ending
      const firstEarned = chapters.findIndex((c) => c.outfitPhase === 'earned');
      expect(firstEarned).toBeGreaterThan(2);
      expect(chapters.slice(0, firstEarned).every((c) => c.outfitPhase === 'normal')).toBe(true);
      expect(chapters.slice(firstEarned).every((c) => c.outfitPhase === 'earned')).toBe(true);
    });
  }

  it('Black Panther story is a plot: stream problem -> herb -> rescue -> Trickster -> protector, no flying', () => {
    const { brief, hero } = cases[0];
    const story = buildContinuousStory(brief, 0, hero);
    const text = story.chapters.map((c) => c.paragraph).join(' ');
    expect(text).toMatch(/heart-shaped herb/);
    expect(text).toMatch(/Mina/);
    expect(text).toMatch(/Shadow Trickster/);
    expect(text).not.toMatch(/\bflew\b|\bflying\b/i);
    expect(story.chapters[0].paragraph).toMatch(/stream/);
    expect(story.chapters[14].paragraph).toMatch(/protector of the hidden garden/);
    // cover = ending scene
    expect(story.coverScene).toContain(story.chapters[14].heading);
    expect(story.coverOutfit).toContain('black panther suit');
  });

  it('guard catches the old v3 template style', () => {
    const old = [
      { heading: 'A', paragraph: 'Ram was a kind, curious child. The wish to help everyone grew stronger in the kind heart.' },
      { heading: 'B', paragraph: 'Ram was a kind, curious child. One continuous origin adventure with a happy ending.' },
    ];
    expect(storyRepetitionProblems(old).length).toBeGreaterThan(2);
  });

  it('every page count 5-15 keeps arc + guard for superhero', () => {
    for (let n = 5; n <= 15; n++) {
      const brief = buildStoryBrief({ storyType: 'superhero', templateId: 'superhero_origin', chapterCount: n, characterName: 'Ram',
        customInstructions: 'heart-shaped herb protector' });
      const chapters = planHybridChapters(brief, 0, cases[0].hero);
      expect(chapters).toHaveLength(n);
      expect(validateHybridChapters(chapters, brief), `n=${n}`).toEqual([]);
    }
  });

  it('reader shows approved story, never heroChapters over hybrid/saved book', () => {
    const page = readFileSync('src/pages/SuperheroStoryBookPage.tsx', 'utf8');
    expect(page).toContain('approvedReaderChapters');
    expect(page).toContain('approved[i].text');
    expect(page).not.toContain('!hybridActive && doneCount');
  });
});
