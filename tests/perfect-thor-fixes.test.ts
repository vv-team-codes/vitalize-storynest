import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildStoryBrief, hybridTitle } from '../src/data/hybridStory';
import { COMIC_COMPOSITION, MASTER_PANELS } from '../src/data/comicDesign';
import { comicPage } from '../src/engines/comicPdf';

const img = { bytes: new Uint8Array([1]), width: 800, height: 1000 };

describe('perfect Thor faults', () => {
  it('title never duplicated', () => {
    const b = buildStoryBrief({ storyType: 'superhero', templateId: 'superhero_origin', chapterCount: 5, characterName: 'Thor' });
    expect(hybridTitle(b)).toBe('Thor the Hero');
    expect(hybridTitle(b)).not.toMatch(/Thor the Thor|Superhero/);
  });
  it('multi-panel comic page, bubbles to respective people, no duplicate in panel', () => {
    for (const s of [COMIC_COMPOSITION, MASTER_PANELS]) {
      expect(s).toMatch(/multi-panel comic/i);
      expect(s).toMatch(/respective people/i);
      expect(s).toMatch(/duplicate/i);
      expect(s).toMatch(/NOT cartoonish/i);
    }
    const flow = readFileSync('src/data/storyboardFlow.ts', 'utf8');
    expect(flow).not.toMatch(/TRANSFORMATION SEQUENCE \(3 insets/);
    expect(flow).toMatch(/SINGLE SCENE ONLY/);
  });
  it('no adventure header in page source or PDF page', () => {
    const page = readFileSync('src/pages/SuperheroStoryBookPage.tsx', 'utf8');
    expect(page).not.toContain('A SUPERHERO ADVENTURE');
    const cover = comicPage(['Im1'], 0, img, { kind: 'cover', title: 'Thor the Hero', paragraph: 'A brave kind heart.', kicker: 'A SUPERHERO ADVENTURE' }, 1);
    expect(cover).not.toContain('ADVENTURE');
    expect(cover).toContain('THOR'); expect(cover).toContain('HERO');
  });
  it('chapter PDF does not reuse photo as inset (one image draw)', () => {
    const ch = comicPage(['Im1'], 0, img, { kind: 'chapter', title: 'Thor Lifts the Hammer', paragraph: 'Thor lifted the hammer high with courage.', chapterNumber: 2 }, 4);
    expect((ch.match(/\/Im1 Do/g) || []).length).toBe(1);
    expect(ch).toContain('THOR LIFTS THE HAMMER');
  });
  it('back outfit uses earned/template outfit in hybrid path', () => {
    const page = readFileSync('src/pages/SuperheroStoryBookPage.tsx', 'utf8');
    expect(page).toContain('template?.outfitAfter');
    const hybrid = readFileSync('src/data/hybridStory.ts', 'utf8');
    expect(hybrid).toContain('earned hero suit or uniform');
  });
});
