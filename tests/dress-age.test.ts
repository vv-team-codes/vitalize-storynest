// Dress continuity + Marvel same-age (user voice 18 Dec 2026
// 18:51 IST, Thor Boy reference): suit only AFTER power/hammer
// reaches the hand; cover = ending scene in final suit (24 Dec 2026); transformation sequence
// panel; Marvel/DC no age growth or AGE labels. Occupations keep
// age growth.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { heroChapters, SUPERHEROES } from '../src/data/superheroes';
import { storyboardPrompt, storyboardPlan, ultraHdPanels, ultraHdPanelPrompt } from '../src/data/storyboardFlow';
import { chapterContents } from '../src/data/storybookEngine';
import { professionDialogue, occupationHelpingVariant } from '../src/data/comicDesign';
import { DREAM_JOBS } from '../src/data/dreamJobs';

describe('dress continuity + Marvel same age', () => {
  it('every hero: normal dress before suit-ready, suit only after, transformation scene', () => {
    for (const hero of SUPERHEROES) {
      for (const pages of [5, 10, 15]) {
        const chs = heroChapters(hero, undefined, pages);
        const firstSuit = chs.findIndex((c) => c.outfit === 'suit');
        expect(firstSuit).toBeGreaterThan(0);
        expect(chs.slice(0, firstSuit).every((c) => c.outfit === 'normal')).toBe(true);
        expect(chs.slice(firstSuit).every((c) => c.outfit === 'suit')).toBe(true);
        expect(chs[firstSuit].heading).toBe('The Suit Is Ready');
        expect(chs[firstSuit].scene).toContain('one single transformation moment');
        expect(chs[firstSuit].scene).toContain('no insets or arrows');
        expect(chs[firstSuit].scene).toContain('holding the power prop');
        expect(chs[firstSuit].scene).toContain('forming the full hero suit');
        expect(chs[firstSuit].scene).toContain('full hero suit');
        // discovery/origin chapter before suit: normal dress in scene text
        expect(chs[firstSuit - 1].outfit).toBe('normal');
      }
    }
  });

  it('hero page builders: no age, no AGE banner, cover ending scene in suit', () => {
    const page = readFileSync('src/pages/SuperheroStoryBookPage.tsx', 'utf8');
    expect(page).not.toContain('age: 30');
    expect(page).not.toContain('- AGE ');
    expect(page).not.toContain('chapterAges');
    expect(page).not.toContain('grown up as adult');
    expect(page).toContain('story ENDING scene');
    expect(page).toContain('NO hero suit, NO cape, NO armour, NO emblem yet');
  });

  it('prompt: same age, dress-after-power strict, single transformation moment', () => {
    const plan = storyboardPlan(5);
    const panels = Array.from({ length: plan.panels }, (_, i) => ({
      kind: (i === 0 ? 'cover' : 'chapter') as 'cover' | 'chapter',
      banner: '', title: 'T', paragraph: 'P.', scene: 'safe at home by a bright window',
      outfit: i < 3 ? 'normal everyday clothes only' : 'hero suit', footer: '', emotion: 'Wonder',
    }));
    const prompt = storyboardPrompt({ plan, childName: 'Thor', gender: 'boy', panels: panels as any, world: 'thunder world' });
    expect(prompt).toContain('SAME AGE IDENTITY');
    expect(prompt).toContain('never an adult');
    expect(prompt).toContain('DRESS STRICT');
    expect(prompt).toContain('Suit ONLY after power/hammer in hand');
    expect(prompt).toContain('transformation = ONE moment');
    expect(prompt).not.toContain('TRANSFORMATION SEQUENCE');
    expect(prompt).toContain('COVER = story ENDING scene');
    expect(prompt).not.toContain('grows up VISIBLY');
    const hd = ultraHdPanelPrompt({ panel: panels[1] as any, ultraIndex: 1, storyPages: 5, childName: 'Thor', gender: 'boy' });
    expect(hd).toContain('NO hero suit, NO cape, NO armour, NO emblem early');
    // derived back panel inherits no-age for hero
    const ultra = ultraHdPanels(panels as any, 5);
    expect(ultra[ultra.length - 1].age).toBeUndefined();
  });

  it('PDF contents: hero no age label, occupation keeps age', () => {
    const hero = chapterContents({ childName: 'Thor', role: 'Hero', baseParagraph: 'One day began. Then help came. Everyone smiled.', index: 0, total: 5 });
    expect(hero.stageLine).not.toMatch(/Age \d/);
    expect(hero.milestone).not.toMatch(/At age/);
    const job = chapterContents({ childName: 'Ram', role: 'Doctor', baseParagraph: 'One day began. Then help came. Everyone smiled.', age: 30, index: 4, total: 5 });
    expect(job.stageLine).toContain('Age 30');
    expect(job.milestone).toContain('At age 30');
  });
});

describe('all occupations growth variety dialogue', () => {
  it('39 jobs each have profession dialogue + varied helping', () => {
    expect(DREAM_JOBS.length).toBe(39);
    for (const job of DREAM_JOBS) {
      const d = professionDialogue(job.title, 'Determined Helping', job.id);
      expect(d.length).toBeGreaterThan(8);
      expect(d).not.toBe('Hold on, everyone. Help is here!');
      const variants = new Set(Array.from({length:8},(_,i)=>occupationHelpingVariant(job.title, job.help, job.place, `${job.id}-${i}`)));
      expect(variants.size).toBeGreaterThan(1);
    }
    expect(professionDialogue('Doctor','Serious and Caring','x')).toMatch(/worry|Breathe|heartbeat|medicine|recovering/);
  });
});
