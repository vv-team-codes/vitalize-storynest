// 18 Dec 2026: provider safety system rejected the Thor
// storyboard (422, no credits). Generation prompts must use
// wholesome fictional-illustrated-character wording: no
// copyrighted hero names, no photorealistic child
// transformation language, no exact minor ages, no distress /
// danger / close-up-face wording. UI/PDF names unchanged.
import { describe, expect, it } from 'vitest';
import {
  SUPERHEROES, heroAction, heroBackHeading, heroBookTitle,
  heroChapters, heroCostume, heroCoverSubtitle, heroDisplayName,
  heroProp, heroShortParagraph,
} from '../src/data/superheroes';
import {
  assignPanelEmotions, chapterAges, emotionForChapter,
  expressionForChapter, lifeStageWording, safetySafeGenerationText,
  storyboardPlan, storyboardPrompt, ultraHdPanelPrompt,
  type StoryboardPanel,
} from '../src/data/storyboardFlow';

const BANNED = [
  /\bThor\b/, /\bMarvel\b/, /\bDC\b/, /war hammer/i, /\bweapon\b/i,
  /\btears\b/i, /\bsweat\b/i, /dust on the face/i, /close-up/i,
  /\bdanger\b/i, /\balarmed\b/i, /uploaded photo/i, /original photo/i,
  /photorealistic/i, /exact same child/i, /body language/i,
  /at age \d+/i, /face close-up/i,
];

function realPanels(hero: any, gender: 'boy' | 'girl', storyPages: number) {
  const heroName = heroDisplayName(hero, gender);
  const chapters = heroChapters(hero, null, storyPages);
  const plan = storyboardPlan(storyPages);
  const child = 'Thor';
  const ages = chapterAges(storyPages);
  const raw: StoryboardPanel[] = [
    { kind: 'cover', banner: 'A SUPERHERO ADVENTURE', age: 30, expression: 'x', title: heroBookTitle(child, heroName).toUpperCase(), paragraph: heroCoverSubtitle(hero, gender), scene: `the same person grown up as adult ${heroName} in a heroic pose over the town at sunset, holding ${heroProp(hero, gender)}`, outfit: `hero suit: ${heroCostume(hero, gender)}`, footer: 'x' },
    ...chapters.map((c: any, i: number) => ({ kind: 'chapter' as const, age: ages[i], expression: expressionForChapter(i, storyPages), emotion: emotionForChapter(i, storyPages).label, banner: `CHAPTER ${i + 1}`, title: c.heading, paragraph: heroShortParagraph(c, child, heroName, gender), scene: c.scene, outfit: c.outfit === 'suit' ? `hero suit: ${heroCostume(hero, gender)}` : 'age-appropriate everyday clothes, no suit yet', footer: 'x' })),
    ...(plan.hasBackPanel ? [{ kind: 'back' as const, banner: 'THE END', age: 30, expression: 'x', title: `${heroBackHeading(hero, gender)} ${child}?`, paragraph: 'x', scene: `the same person grown up as adult ${heroName} waving kindly to the rescued people at sunset`, outfit: `hero suit: ${heroCostume(hero, gender)}`, footer: 'ekiddy.com' }] : []),
  ];
  const panels = assignPanelEmotions(raw, `${hero.id}-${child}-seed`);
  const world = `${heroName} — signature power: ${heroAction(hero, gender)}, signature prop: ${heroProp(hero, gender)}, suit: ${heroCostume(hero, gender)}; places and props from ${heroName}'s own world, not a generic village`;
  return { plan, panels, world };
}

describe('storyboard safety wording', () => {
  it('sanitiser genericises hero names and trigger words', () => {
    const out = safetySafeGenerationText(
      'Thor with a war hammer, tears and sweat, CLOSE-UP face shot, danger, uploaded photo, Marvel');
    for (const re of BANNED) expect(out).not.toMatch(re);
    expect(out).toContain('thunder helper hero');
    expect(out).toContain('medium close framing');
  });

  it('life stages: young child -> teen -> adult illustrated character', () => {
    expect(lifeStageWording(8)).toContain('young child story character');
    expect(lifeStageWording(15)).toContain('teenage story character');
    expect(lifeStageWording(30)).toContain('adult illustrated story character');
  });

  it('every real hero prompt is safety-worded and under cap', () => {
    for (const hero of SUPERHEROES as any[]) {
      for (const gender of ['boy', 'girl'] as const) {
        for (const pages of [5, 10, 15]) {
          const { plan, panels, world } = realPanels(hero, gender, pages);
          const prompt = storyboardPrompt({ plan, childName: 'Thor', gender, panels, world });
          for (const re of BANNED) {
            expect(prompt, `${hero.id} ${gender} ${pages}p banned ${re}`).not.toMatch(re);
          }
          expect(prompt).toContain('fictional illustrated');
          expect(prompt).toContain('fully clothed modest outfits');
          expect(prompt).toContain('FAMILY-FRIENDLY');
          expect(prompt).toContain('no copyrighted character likeness');
          expect(prompt.length).toBeLessThanOrEqual(30000);
        }
      }
    }
  });

  it('Ultra HD panel prompt is safety-worded too', () => {
    const hero = (SUPERHEROES as any[]).find((h) => h.id === 'thor');
    const { panels, world } = realPanels(hero, 'boy', 5);
    panels.forEach((panel, i) => {
      const prompt = ultraHdPanelPrompt({
        panel, ultraIndex: i, storyPages: 5, childName: 'Thor', gender: 'boy', world,
      });
      for (const re of BANNED) expect(prompt).not.toMatch(re);
      expect(prompt).toContain('fully clothed, modest outfit');
      expect(prompt.length).toBeLessThan(6000);
    });
  });

  it('occupation prompt keeps job world, safety-worded', () => {
    const plan = storyboardPlan(5);
    const ages = chapterAges(5);
    const panels: StoryboardPanel[] = [
      { kind: 'cover', age: 30, banner: 'K', title: 'T', paragraph: 'p', scene: 'the same person grown up, proudly wearing the Doctor outfit at a hospital', outfit: 'white coat', footer: 'f' },
      ...ages.map((age, i) => ({
        kind: 'chapter' as const, age, banner: `CHAPTER ${i + 1}`, title: `T${i + 1}`,
        paragraph: 'p', scene: `hospital scene ${i + 1}`, outfit: 'clothes', footer: 'f',
      })),
    ];
    const prompt = storyboardPrompt({
      plan, childName: 'Ram', gender: 'boy', panels: assignPanelEmotions(panels, 'doctor-ram'),
      world: 'Doctor — workplace: hospital ward, helps patients, outfit: white coat',
    });
    for (const re of BANNED) expect(prompt).not.toMatch(re);
    expect(prompt).toContain('Doctor');
    expect(prompt).toContain('hospital ward');
  });
});
