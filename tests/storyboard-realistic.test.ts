// 18 Dec 2026 14:40 IST: "ilustrate ilama realistic ha sonan"
// (sir said realistic, without illustration — supersedes the
// 14:36 comic-book direction). Style = photorealistic real-life
// photography; age growth must be CLEAR (audit:
// 18/24/30/cover/back all teen-looking); chapter text must match
// the softened scene (audit: Ch1 text shoes-wet vs window image).
import { describe, expect, it } from 'vitest';
import {
  SUPERHEROES, heroChapters, heroDisplayName, heroShortParagraph,
} from '../src/data/superheroes';
import { DREAM_JOBS, dreamChapters, genericGenerationText } from '../src/data/dreamJobs';
import {
  STORYBOOK_IMAGE_STYLE, lifeStageWording,
} from '../src/data/storyboardFlow';

describe('realistic style, no illustration', () => {
  it('style is realistic photography, not illustration/comic/cartoon', () => {
    for (const w of ['photorealistic cinematic real-life photography',
      'real skin texture', 'real hair strands', 'real fabric weave',
      'natural true-to-life light', 'realistic emotion, activity and posture',
      'NOT illustration, NOT illustrated comic art, NOT cartoon, NOT anime',
      'realistic photo comic-panel layout',
      'no ink outlines, no halftone dots']) {
      expect(STORYBOOK_IMAGE_STYLE).toContain(w);
    }
    expect(STORYBOOK_IMAGE_STYLE).not.toContain('normal comic book illustration');
    expect(STORYBOOK_IMAGE_STYLE).not.toContain('bold clean black ink outlines');
  });

  it('age growth is clear at every life stage', () => {
    expect(lifeStageWording(8)).toContain('small and short with a round young face');
    expect(lifeStageWording(12)).toContain('older child');
    expect(lifeStageWording(12)).toContain('taller than the young child');
    expect(lifeStageWording(18)).toContain('young adult');
    expect(lifeStageWording(18)).toContain('clearly NOT a teenager');
    expect(lifeStageWording(24)).toContain('clearly NOT a teenager');
    expect(lifeStageWording(30)).toContain('in their thirties');
    expect(lifeStageWording(30)).toContain('mature face shape and jawline');
    expect(lifeStageWording(30)).toContain('broader adult build');
    expect(lifeStageWording(30)).toContain('adult hairstyle');
    // No exact minor ages in generation wording.
    for (const a of [8, 12, 15, 18, 24, 30]) {
      expect(lifeStageWording(a)).not.toMatch(/age \d+/i);
    }
  });

  it('hero chapter text matches softened scenes (all heroes/pages)', () => {
    for (const hero of SUPERHEROES as any[]) {
      for (const gender of ['boy', 'girl'] as const) {
        for (const pages of [5, 10, 15]) {
          const heroName = heroDisplayName(hero, gender);
          for (const c of heroChapters(hero, null, pages)) {
            const text = heroShortParagraph(c, 'Ram', heroName, gender);
            expect(text, `${hero.id} ${c.heading}`).not.toMatch(
              /shoes getting wet|edge of the water|rushing water|flood|shivering|calling out for help|people were stuck/i);
            if (c.heading === 'The Problem') {
              expect(text).toContain('safe at home by the window');
              expect(text).toContain('gentle rain');
              expect(text).toContain('shallow puddles');
              expect(text).toContain('waiting safely under a shelter');
              expect(c.scene).toContain('safe at home by a bright window');
            }
            if (c.heading === 'The Trouble Returns') {
              expect(text).toContain('wooden walkway');
              expect(c.scene).toContain('wooden walkway');
            }
          }
        }
      }
    }
  });

  it('occupation text/scene carry no peril wording after genericising', () => {
    for (const job of DREAM_JOBS as any[]) {
      for (const pages of [5, 10, 15]) {
        for (const c of dreamChapters(job, null as any, pages)) {
          const scene = genericGenerationText(c.scene('boy') || c.heading);
          expect(scene, `${job.id} ${c.heading}`).not.toMatch(
            /burning building|injured|scared patient|lost child|flood/i);
        }
      }
    }
  });
});
