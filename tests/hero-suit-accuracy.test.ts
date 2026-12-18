import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  SUPERHEROES, heroChapters, heroCostume, heroStoryboardSheetPrompt, heroSuitRule,
} from '../src/data/superheroes';
import { buildStoryBrief, planHybridChapters } from '../src/data/hybridStory';
import { storyboardPlan, storyboardPrompt, ultraHdPanelPrompt } from '../src/data/storyboardFlow';

const byId = (id: string) => SUPERHEROES.find((h) => h.id === id)!;

describe('hero suit accuracy (Thor got Flash suit, 18 Dec 2026)', () => {
  it('Thor exact suit, Flash emblem banned', () => {
    const rule = heroSuitRule(byId('thor'), 'boy');
    expect(rule).toMatch(/silver-black Asgardian armour/);
    expect(rule).toMatch(/round silver discs/);
    expect(rule).toMatch(/red cape/);
    expect(rule).toMatch(/war hammer/);
    expect(rule).toMatch(/NO chest emblem/);
    expect(rule).toMatch(/banned:.*red speed suit\/lightning-bolt chest emblem/);
    expect(heroCostume(byId('thor'), 'boy')).not.toMatch(/lightning-bolt|red suit/);
  });

  it('every hero rule names own suit and bans other emblems', () => {
    for (const hero of SUPERHEROES) {
      for (const gender of ['boy', 'girl'] as const) {
        const rule = heroSuitRule(hero, gender);
        expect(rule).toContain(heroCostume(hero, gender));
        expect(rule).toMatch(/SUIT ACCURACY MANDATORY/);
        expect(rule).toMatch(/NEVER another hero's suit/);
        expect(rule).toMatch(/No generic suit/);
      }
    }
    expect(heroSuitRule(byId('flash'), 'boy')).toMatch(/gold lightning-bolt symbol in a white circle/);
    expect(heroSuitRule(byId('flash'), 'boy')).not.toMatch(/banned:.*lightning-bolt chest emblem/);
    expect(heroSuitRule(byId('superman'), 'boy')).toMatch(/S shield/);
    expect(heroSuitRule(byId('spider'), 'boy')).toMatch(/web pattern.*spider symbol/);
    expect(heroSuitRule(byId('iron'), 'boy')).toMatch(/red-gold metal armoured suit.*arc light/);
    expect(heroSuitRule(byId('batman'), 'boy')).toMatch(/bat symbol/);
    expect(heroSuitRule(byId('captain'), 'boy')).toMatch(/round red, white and blue shield/);
    expect(heroSuitRule(byId('hulk'), 'boy')).toMatch(/green skin.*purple trousers/);
    expect(heroSuitRule(byId('panther'), 'boy')).toMatch(/black panther suit in black vibranium/);
    expect(heroSuitRule(byId('wonder'), 'girl')).toMatch(/gold tiara.*golden lasso/);
    expect(heroSuitRule(byId('aquaman'), 'boy')).toMatch(/gold scale armour.*golden trident/);
  });

  it('hybrid Thor chapters carry exact suit, never generic', () => {
    const brief = buildStoryBrief({
      storyType: 'superhero', templateId: 'superhero_origin',
      chapterCount: 5, characterName: 'Thor',
      customInstructions: 'Normal dress first, suit only after the hammer.',
    });
    const chapters = planHybridChapters(brief, 0, {
      subject: 'Thor', world: 'Thor world', prop: 'a short-handled war hammer',
      outfitAfter: heroSuitRule(byId('thor'), 'boy'),
    });
    const earned = chapters.filter((c) => c.outfitPhase === 'earned');
    expect(earned.length).toBeGreaterThan(0);
    for (const c of earned) {
      expect(c.outfit).toMatch(/Asgardian armour/);
      expect(c.outfit).not.toMatch(/brave hero suit/);
    }
    expect(chapters[0].outfitPhase).toBe('normal');
  });

  it('storyboard + HD prompts carry suit rule and ban', () => {
    const chapters = heroChapters(byId('thor'), 'thor-worthy', 5);
    const sheet = heroStoryboardSheetPrompt(byId('thor'), 'boy', chapters, 3, 2, [
      { kind: 'cover' },
      ...chapters.map((_, i) => ({ kind: 'chapter' as const, chapterIndex: i })),
    ]);
    expect(sheet).toMatch(/SUIT ACCURACY MANDATORY/);
    expect(sheet).toMatch(/Asgardian armour/);

    const plan = storyboardPlan(5);
    const panels = [
      { kind: 'cover' as const, banner: '', title: 'Thor', paragraph: 'p', scene: 's', outfit: heroSuitRule(byId('thor'), 'boy'), footer: '' },
      ...chapters.map((c) => ({
        kind: 'chapter' as const, banner: '', title: c.heading, paragraph: 'p',
        scene: c.scene, outfit: c.outfit === 'suit' ? heroSuitRule(byId('thor'), 'boy') : 'normal everyday clothes', footer: '',
      })),
    ];
    const prompt = storyboardPrompt({ plan, childName: 'Thor', gender: 'boy', panels, world: heroSuitRule(byId('thor'), 'boy') });
    expect(prompt).toMatch(/SUIT ACCURACY: exact outfit only/);
    const hd = ultraHdPanelPrompt({ panel: panels[panels.length - 1], ultraIndex: 5, storyPages: 5, childName: 'Thor', gender: 'boy' });
    expect(hd).toMatch(/SUIT ACCURACY/);
    expect(hd).toMatch(/Asgardian armour/);
  });

  it('page wires hybrid override from selected hero', () => {
    const page = readFileSync('src/pages/SuperheroStoryBookPage.tsx', 'utf8');
    expect(page).toMatch(/hybridHeroOverride/);
    expect(page).toMatch(/outfitAfter: heroSuitRule\(hero, gender\)/);
    expect(page).not.toMatch(/hero suit: \$\{heroCostume/);
  });
});
