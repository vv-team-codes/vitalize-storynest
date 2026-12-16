import { describe, expect, it } from 'vitest';
import {
  POWER_PATHS,
  SUPERHEROES,
  heroBookFileName,
  heroChapters,
  heroDisplayName,
  heroSafePrompt,
  heroStagePrompt,
  inferGenderFromText,
} from '../src/data/superheroes';

describe('superhero storybook', () => {
  it('has Marvel and DC heroes with boy/girl adaptation', () => {
    expect(SUPERHEROES.some((h) => h.universe === 'Marvel')).toBe(true);
    expect(SUPERHEROES.some((h) => h.universe === 'DC')).toBe(true);
    const byId = (id: string) => SUPERHEROES.find((h) => h.id === id)!;
    expect(heroDisplayName(byId('iron'), 'girl')).toBe('Iron Girl');
    expect(heroDisplayName(byId('superman'), 'girl')).toBe('Supergirl');
    expect(heroDisplayName(byId('batman'), 'girl')).toBe('Batgirl');
    expect(heroDisplayName(byId('spider'), 'girl')).toBe('Spider Girl');
  });

  it('every power path is a 10-page child-voice story, 3 paragraphs a page', () => {
    for (const path of POWER_PATHS) {
      const chapters = heroChapters(path.id);
      expect(chapters).toHaveLength(10);
      expect(chapters[0].heading).toBe('My Voice');
      expect(chapters[1].heading).toBe('The Problem');
      expect(chapters.some((c) => c.heading === 'The Suit Is Ready')).toBe(true);
      expect(chapters[chapters.length - 1].power).toBe(100);
      for (const chapter of chapters) {
        const paras = chapter.paragraphs('Diya', 'Iron Girl', 'girl');
        expect(paras).toHaveLength(3);
        for (const para of paras) expect(para.length).toBeGreaterThan(80);
      }
    }
  });

  it('prompts carry plain chest, no logo, sky space for cover title', () => {
    const hero = SUPERHEROES[0];
    const chapters = heroChapters('research');
    chapters.forEach((chapter, i) => {
      const prompt = heroStagePrompt(hero, chapter, 'girl', i);
      expect(prompt).toContain('no logo');
      expect(prompt).toContain('clear open sky');
      expect(heroSafePrompt(chapter, 'girl')).toContain('no emblem');
    });
  });

  it('filename and gender inference', () => {
    expect(heroBookFileName('Diya')).toBe('Diya story book.pdf');
    expect(inferGenderFromText('a young girl smiling')).toBe('girl');
    expect(inferGenderFromText('a young boy smiling')).toBe('boy');
    expect(inferGenderFromText('a child smiling')).toBeNull();
  });
});
