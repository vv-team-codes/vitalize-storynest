// 18 Dec 2026: Thor 5-page storyboard prompt was 12,183 chars,
// over the backend 12,000 storyboard cap — rejected as
// "invalid request" before any provider call. Real hero prompts
// (not short fake test scenes) must stay under the backend cap.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  SUPERHEROES, heroAction, heroBackHeading, heroBookTitle, heroChapters,
  heroCostume, heroCoverSubtitle, heroDisplayName, heroProp, heroShortParagraph,
} from '../src/data/superheroes';
import {
  assignPanelEmotions, chapterAges, emotionForChapter, expressionForChapter,
  storyboardPlan, storyboardPrompt, type StoryboardPanel,
} from '../src/data/storyboardFlow';

const apiSource = readFileSync(new URL('../api/generate-image-openrouter.js', import.meta.url), 'utf8');
const capMatch = apiSource.match(/body\.storyboard === true \? (\d+) : 6000/);
const STORYBOARD_CAP = capMatch ? Number(capMatch[1]) : 0;

function realPrompt(hero: any, gender: 'boy' | 'girl', storyPages: number): string {
  const heroName = heroDisplayName(hero, gender);
  const chapters = heroChapters(hero, null, storyPages);
  const plan = storyboardPlan(storyPages);
  const child = 'Thor';
  const title = heroBookTitle(child, heroName);
  const ages = chapterAges(storyPages);
  const raw: StoryboardPanel[] = [
    { kind: 'cover', banner: 'A SUPERHERO ADVENTURE', age: 30, expression: 'x', title: title.toUpperCase(), paragraph: heroCoverSubtitle(hero, gender), scene: `the same person grown up as adult ${heroName} in a heroic pose over the town at sunset, holding ${heroProp(hero, gender)}`, outfit: `hero suit: ${heroCostume(hero, gender)}`, footer: `A storybook starring ${child}` },
    ...chapters.map((c: any, i: number) => ({ kind: 'chapter' as const, age: ages[i], expression: expressionForChapter(i, storyPages), emotion: emotionForChapter(i, storyPages).label, banner: `CHAPTER ${i + 1}`, title: c.heading, paragraph: heroShortParagraph(c, child, heroName, gender), scene: c.scene, outfit: c.outfit === 'suit' ? `hero suit: ${heroCostume(hero, gender)}` : 'age-appropriate everyday clothes, no suit yet', footer: 'x' })),
    ...(plan.hasBackPanel ? [{ kind: 'back' as const, banner: 'THE END', age: 30, expression: 'x', title: `${heroBackHeading(hero, gender)} ${child}?`, paragraph: 'x', scene: `the same person grown up as adult ${heroName} waving kindly to the rescued people at sunset`, outfit: `hero suit: ${heroCostume(hero, gender)}`, footer: 'ekiddy.com' }] : []),
  ];
  const panels = assignPanelEmotions(raw, `${hero.id}-${child}-seed`);
  return storyboardPrompt({ plan, childName: child, gender, panels, world: `${heroName} — signature power: ${heroAction(hero, gender)}, signature prop: ${heroProp(hero, gender)}, suit: ${heroCostume(hero, gender)}; places and props from ${heroName}'s own world, not a generic village` });
}

describe('storyboard prompt vs backend cap', () => {
  it('backend storyboard cap is raised and diagnostic', () => {
    expect(STORYBOARD_CAP).toBeGreaterThanOrEqual(30000);
    expect(apiSource).toContain("reason: 'prompt-too-long'");
  });
  it('every real hero prompt fits the cap at 5/10/15 pages', () => {
    for (const hero of SUPERHEROES as any[]) {
      for (const gender of ['boy', 'girl'] as const) {
        for (const pages of [5, 10, 15]) {
          const prompt = realPrompt(hero, gender, pages);
          expect(prompt.length, `${hero.id} ${gender} ${pages}p: ${prompt.length}`).toBeLessThanOrEqual(STORYBOARD_CAP);
        }
      }
    }
  });
});
