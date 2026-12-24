// 22 Dec 2026: every 15-page route failed before any picture —
// hybrid beats cycled (repeated scenes, outfit back to normal
// dress), custom story ignored the outline, and the storyboard
// prompt was rejected as too long (max 4000). These tests lock
// 5/10/15 pages for superhero, custom, fantasy, career and the
// Marvel/DC hero route: unique scenes, monotonic outfit, prompt
// safely under the cap.
import { describe, expect, it } from 'vitest';
import {
  buildStoryBrief, customClauses, planHybridChapters,
  validateHybridChapters, type StoryType,
} from '../src/data/hybridStory';
import { buildStoryBible, validateStoryBible } from '../src/data/storybookEngine';
import {
  SUPERHEROES, heroChapters, heroCostume, heroSuitRule,
} from '../src/data/superheroes';
import {
  STORYBOARD_PROMPT_MAX, storyboardPlan, storyboardPrompt,
  type StoryboardPanel,
} from '../src/data/storyboardFlow';

const CUSTOM =
  'Ram finds a glowing hammer. Then Ram saves a village from a flood. ' +
  'After that Ram helps a lost puppy. Ram fixes a broken bridge. ' +
  'Everyone celebrates together under rainbow lights.';

const briefFor = (type: StoryType, n: number) => buildStoryBrief({
  storyType: type,
  templateId: type === 'superhero' ? 'superhero_origin'
    : type === 'fantasy' ? 'magical_kingdom'
    : type === 'career' ? 'doctor_journey' : null,
  customInstructions: type === 'custom' ? CUSTOM : '',
  chapterCount: n,
  characterName: 'Ram',
});

const monotonic = (phases: string[]) => {
  const first = phases.indexOf('earned');
  return first > 0 && phases.slice(first).every((p) => p === 'earned');
};

describe('15-page storybook fixes (22 Dec 2026)', () => {
  it.each(['superhero', 'custom', 'fantasy', 'career'] as StoryType[])(
    '%s: unique scenes + monotonic outfit at 5/10/15 pages', (type) => {
      for (const n of [5, 10, 15]) {
        const brief = briefFor(type, n);
        const chapters = planHybridChapters(brief);
        expect(chapters.length, `${type} ${n}`).toBe(n);
        expect(new Set(chapters.map((c) => c.scene)).size, `${type} ${n} scenes`).toBe(n);
        expect(new Set(chapters.map((c) => c.heading)).size, `${type} ${n} headings`).toBe(n);
        expect(monotonic(chapters.map((c) => c.outfitPhase)), `${type} ${n} outfit`).toBe(true);
        expect(validateHybridChapters(chapters, brief), `${type} ${n}`).toEqual([]);
        // The full story check the page runs before any picture.
        const bible = buildStoryBible({
          childName: 'Ram', characterType: type, theme: 't', origin: 'o',
          costumeProgression: 'normal then earned', mainConflict: 'c',
          resolution: 'r',
          seeds: chapters.map((c) => ({
            title: c.heading, paragraph: c.paragraph, scene: c.scene,
            location: c.scene, outfitState: c.outfit,
            outfitPhase: c.outfitPhase, props: c.prop,
          })),
        });
        expect(validateStoryBible(bible, n), `${type} ${n} bible`).toEqual([]);
      }
    });

  it('custom story weaves requested ELEMENTS as events, never pastes clauses', () => {
    // 25 Dec 2026: raw clause paste was the repeated-words bug.
    expect(customClauses(CUSTOM).length).toBe(5);
    const chapters = planHybridChapters(briefFor('custom', 15));
    const text = chapters.map((c) => c.paragraph).join(' ').toLowerCase();
    for (const element of ['hammer', 'bridge', 'puppy']) expect(text).toContain(element);
    expect(text).not.toContain('ram finds a glowing hammer');
    expect(new Set(chapters.map((c) => c.paragraph)).size).toBe(15);
  });

  it('every Marvel/DC hero: unique scenes + suit monotonic at 5/10/15', () => {
    for (const hero of SUPERHEROES as any[]) {
      for (const n of [5, 10, 15]) {
        const chapters = heroChapters(hero, null, n);
        expect(chapters.length, `${hero.id} ${n}`).toBe(n);
        expect(new Set(chapters.map((c: any) => c.scene)).size, `${hero.id} ${n} scenes`).toBe(n);
        const phases = chapters.map((c: any) => (c.outfit === 'suit' ? 'earned' : 'normal'));
        expect(monotonic(phases), `${hero.id} ${n} outfit`).toBe(true);
        expect(chapters.map((c: any) => c.scene).join(' ')).not.toMatch(/inset sub-panels|TRANSFORMATION SEQUENCE/i);
      }
    }
  });

  it('storyboard prompt stays under 3800 chars at 5/10/15 pages, all heroes', () => {
    expect(STORYBOARD_PROMPT_MAX).toBeLessThanOrEqual(3800);
    for (const hero of SUPERHEROES as any[]) {
      for (const n of [5, 10, 15]) {
        const plan = storyboardPlan(n);
        const chapters = heroChapters(hero, null, n);
        const panels: StoryboardPanel[] = [
          { kind: 'cover', banner: '', title: 'T', paragraph: 'p', scene: 'the child in normal dress in a brave poster pose dreaming of the adventure', outfit: 'normal everyday clothes only — NO hero suit, NO cape, NO armour', footer: 'f', expression: 'warm confident smile' },
          ...chapters.map((c: any) => ({
            kind: 'chapter' as const, banner: '', title: c.heading, paragraph: 'p',
            scene: c.scene,
            outfit: c.outfit === 'suit' ? `hero suit: ${heroSuitRule(hero, 'boy')}` : 'normal everyday clothes only — NO hero suit yet',
            footer: 'f', expression: 'determined expression', bodyLanguage: 'leaning forward bravely',
          })),
          ...(plan.hasBackPanel ? [{ kind: 'back' as const, banner: '', title: 'B', paragraph: 'p', scene: 'waving kindly to everyone helped at sunset', outfit: `hero suit: ${heroCostume(hero, 'boy')}`, footer: 'f' }] : []),
        ];
        const prompt = storyboardPrompt({
          plan, childName: 'Ram', gender: 'boy', panels,
          world: `${hero.id} world — signature power, prop, suit, places and props from this hero only, not a generic village`,
        });
        expect(prompt.length, `${hero.id} ${n}p: ${prompt.length}`).toBeLessThanOrEqual(3800);
        expect(prompt).toContain('FACE IDENTITY - HIGHEST PRIORITY');
        expect(prompt).toContain('DRESS STRICT');
        expect(prompt).toContain('IMAGE ONLY');
        // Every panel is present (never sliced off by the guard).
        expect(prompt).toContain(`${plan.panels} `);
      }
    }
  });

  it('hybrid 15-page storyboard prompt also fits the cap', () => {
    for (const type of ['superhero', 'custom', 'career'] as StoryType[]) {
      const brief = briefFor(type, 15);
      const chapters = planHybridChapters(brief);
      const plan = storyboardPlan(15);
      const panels: StoryboardPanel[] = [
        { kind: 'cover', banner: '', title: 'T', paragraph: 'p', scene: 'normal dress poster pose', outfit: 'normal everyday clothes', footer: 'f' },
        ...chapters.map((c) => ({
          kind: 'chapter' as const, banner: '', title: c.heading,
          paragraph: c.paragraph, scene: c.scene, outfit: c.outfit,
          age: c.age, footer: 'f',
        })),
      ];
      const prompt = storyboardPrompt({ plan, childName: 'Ram', gender: 'boy', panels, world: 'story world' });
      expect(prompt.length, `${type}: ${prompt.length}`).toBeLessThanOrEqual(3800);
    }
  });
});
