// 18 Dec 2026: provider safety system rejected the Thor
// storyboard (422, no credits). Generation prompts must use
// wholesome fictional-character wording in realistic
// family-storybook photography: no copyrighted hero names,
// no transformation language about a real child, no exact minor ages, no distress /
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
  /exact same child/i, /body language/i,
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

  it('life stages: young child -> teen -> adult character', () => {
    expect(lifeStageWording(8)).toContain('young child story character');
    expect(lifeStageWording(15)).toContain('teenage story character');
    expect(lifeStageWording(30)).toContain('adult story character in their thirties');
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
          expect(prompt).toContain('photorealistic cinematic real-life photography');
          expect(prompt).toContain('NOT illustration, NOT illustrated comic art');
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

// 18 Dec 2026: HD Chapter 1 "The Problem" refused twice
// (6/7 saved). Saved panels carry the old flooded-road scene,
// so prompts built from SAVED scene text must come out safe.
import { DREAM_JOBS } from '../src/data/dreamJobs';

const TRIGGER = [
  /\bflood/i, /\bstuck\b/i, /calling (out )?for help/i,
  /\bworried\b/i, /\bafraid\b/i, /\bscared\b/i, /\bfear\b/i,
  /\bpanic\b/i, /\bhelpless\b/i, /\bshivering\b/i,
  /\bstorm/i, /\bdanger/i, /\brescue/i, /\bstruggling\b/i,
  /\bfrustrated\b/i, /\banxious\b/i, /\bnervous\b/i,
  /burning building/i, /injured/i, /lost child/i,
];

describe('chapter 1 HD safety (saved old scene)', () => {
  it('old flooded-road scene becomes a safe window scene', () => {
    const out = safetySafeGenerationText(
      'standing at the edge of a flooded road in everyday clothes, people stuck on the other side calling for help, heavy rain clouds, worried expression');
    for (const re of TRIGGER) expect(out).not.toMatch(re);
    expect(out).toContain('safe at home by a bright window');
    expect(out).toContain('neighbours waiting safely under a shelter');
    expect(out).toContain('thinking how to help');
    expect(out).toContain('everyone safe');
  });

  it('every hero HD panel prompt is trigger-free (all pages/genders)', () => {
    for (const hero of SUPERHEROES as any[]) {
      for (const gender of ['boy', 'girl'] as const) {
        for (const pages of [5, 10, 15]) {
          const { panels, world } = realPanels(hero, gender, pages);
          panels.forEach((panel: any, i: number) => {
            const prompt = ultraHdPanelPrompt({
              panel, ultraIndex: i, storyPages: pages,
              childName: 'Thor', gender, world,
            });
            for (const re of [...BANNED, ...TRIGGER]) {
              expect(prompt, `${hero.id} ${gender} ${pages}p panel ${i} ${re}`).not.toMatch(re);
            }
            expect(prompt).toContain('safe and comfortable');
          });
          // Chapter 1 specifically: safe, thoughtful, helping.
          const ch1 = ultraHdPanelPrompt({
            panel: panels[1], ultraIndex: 1, storyPages: pages,
            childName: 'Thor', gender, world,
          });
          expect(ch1).toContain('safe at home');
        }
      }
    }
  });

  it('every occupation prompt is trigger-free', () => {
    for (const job of DREAM_JOBS as any[]) {
      const plan = storyboardPlan(5);
      const ages = chapterAges(5);
      const scenes = [
        job.spark,
        `studying ${job.study} at a desk at home, thoughtful`,
        `practising for ${job.exam} with books and a notebook`,
        `${job.training}, learning with a kind mentor`,
        `helping ${job.help} ${job.place}`,
      ];
      const panels: StoryboardPanel[] = [
        { kind: 'cover', age: 30, banner: 'K', title: 'T', paragraph: 'p', scene: `proudly wearing ${job.outfit}, helping ${job.help} ${job.place}`, outfit: job.outfit, footer: 'f' },
        ...ages.map((age, i) => ({
          kind: 'chapter' as const, age, banner: `CHAPTER ${i + 1}`, title: `T${i + 1}`,
          paragraph: 'p', scene: scenes[i], outfit: i === 4 ? job.outfit : 'everyday clothes', footer: 'f',
        })),
      ];
      const assigned = assignPanelEmotions(panels, `${job.id}-ram`);
      const world = `${job.title} — workplace: ${job.place}, helps ${job.help}, outfit: ${job.outfit}`;
      const prompt = storyboardPrompt({ plan, childName: 'Ram', gender: 'boy', panels: assigned, world });
      for (const re of [...BANNED, ...TRIGGER]) {
        expect(prompt, `${job.id} storyboard ${re}`).not.toMatch(re);
      }
      assigned.forEach((panel, i) => {
        const hd = ultraHdPanelPrompt({
          panel, ultraIndex: i, storyPages: 5, childName: 'Ram', gender: 'boy', world,
        });
        for (const re of [...BANNED, ...TRIGGER]) {
          expect(hd, `${job.id} HD panel ${i} ${re}`).not.toMatch(re);
        }
      });
    }
  });
});
