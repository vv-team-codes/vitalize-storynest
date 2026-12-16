import { describe, it, expect } from 'vitest';
import {
  SUPERHEROES,
  extractCharacterTraits,
  heroBackCoverPrompt,
  heroChapters,
  heroCoverPrompt,
  heroDisplayName,
  heroSafePrompt,
  heroShortParagraph,
  heroStagePrompt,
} from '../src/data/superheroes';
import { characterCropDataUrl, faceCropDataUrl } from '../src/engines/faceCrop';

const byId = (id: string) => SUPERHEROES.find((h) => h.id === id)!;

describe('StoryNest storybook face and story consistency improvements', () => {
  it('starts powerless chapters at 0% with cohesive 5-page opening and no skipped power jumps', () => {
    for (const hero of SUPERHEROES) {
      const five = heroChapters(hero, undefined, 5, 'boy');
      expect(five[0].heading).toBe('The Problem');
      expect(five[0].power).toBe(0);
      const p1 = five[0].paragraphs('Lio', heroDisplayName(hero, 'boy'), 'boy').join(' ');
      expect(p1).not.toMatch(/^Then the big rain came/);

      const suitChapter = five[2];
      expect(suitChapter.heading).toBe('The Suit Is Ready');
      const suitText = heroShortParagraph(suitChapter, 'Lio', heroDisplayName(hero, 'boy'), 'boy');
      expect(suitText).not.toContain('fifty percent');
      expect(suitText).not.toContain('ten percent');
    }
  });

  it('uses hero-specific rescue scenes and dry celebration endings without flooded street repetition', () => {
    const spider = heroChapters(byId('spider'), 'spider-bite', 5, 'boy');
    expect(spider[3].scene).toMatch(/spider-web rescue/i);
    expect(spider[4].scene).toMatch(/DRY sunlit town street/i);
    expect(spider[4].scene).toMatch(/NO floodwater/i);

    const aquaman = heroChapters(byId('aquaman'), 'aquaman-rescue', 5, 'boy');
    expect(aquaman[3].scene).toMatch(/aqua wave/i);
    expect(aquaman[3].paragraphs('Lio', 'Aquaman', 'boy')[2]).toMatch(/ocean power/i);

    const capBoy = heroChapters(byId('captain'), 'captain-chosen', 5, 'boy');
    const capGirl = heroChapters(byId('captain'), 'captain-chosen', 5, 'girl');
    expect(capBoy[3].scene).toMatch(/shield/i);
    expect(capGirl[3].scene).toMatch(/star-flight/i);
  });

  it('uses semi-realistic 3D style, single-hero rule, and keeps clear sky off story chapters', () => {
    const hero = byId('aquaman');
    const chapters = heroChapters(hero, 'aquaman-rescue', 5, 'boy');
    for (let i = 0; i < chapters.length; i++) {
      for (const prompt of [
        heroStagePrompt(hero, chapters[i], 'boy', i, chapters.length, 'Lio'),
        heroSafePrompt(hero, chapters[i], 'boy', i, chapters.length, 'Lio'),
      ]) {
        expect(prompt).toContain('semi-realistic 3D');
        expect(prompt).not.toContain('colourful cartoon style');
        expect(prompt).not.toContain('clear open sky');
        expect(prompt).toContain('SINGLE HERO ONLY');
      }
    }
    const cover = heroCoverPrompt(hero, 'boy');
    const back = heroBackCoverPrompt(hero, 'boy');
    expect(cover).toContain('semi-realistic 3D');
    expect(cover).toContain('clear open sky');
    expect(cover).toContain('SINGLE HERO ONLY');
    expect(back).toContain('semi-realistic 3D');
    expect(back).toContain('SINGLE HERO ONLY');
  });

  it('extracts physical traits from picture notes without leaking photo clothes or ages', () => {
    const notes =
      'A young boy smiling outdoors. Lio — a 7-year-old boy; skin: warm medium brown; ' +
      'face: round cheeks, thick dark eyebrows, warm brown eyes, gentle smile; ' +
      'hair: short neat black wavy hair; outfit: red collared polo shirt and blue denim overalls; ' +
      'expression: cheerful; SAME character in every scene.';
    const traits = extractCharacterTraits(notes);
    expect(traits).toContain('skin: warm medium brown');
    expect(traits).toContain('face: round cheeks');
    expect(traits).toContain('hair: short neat black wavy hair');
    expect(traits).not.toMatch(/polo|overalls|outfit|year-old/i);

    const prompt = heroStagePrompt(byId('spider'), heroChapters(byId('spider'), 'spider-bite', 5, 'boy')[0], 'boy', 0, 5, 'Lio', notes);
    expect(prompt).toContain('warm medium brown');
    expect(prompt).not.toContain('overalls');
  });

  it('crops uploaded photos tightly and skips face-only crop when FaceDetector sees no prominent face', async () => {
    const prevImage = (globalThis as any).Image;
    const prevDoc = (globalThis as any).document;
    const prevWin = (globalThis as any).window;
    const draws: Array<{ sx: number; sy: number; sw: number; sh: number }> = [];

    (globalThis as any).Image = class {
      naturalWidth = 390;
      naturalHeight = 280;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_v: string) {
        queueMicrotask(() => this.onload && this.onload());
      }
    };
    (globalThis as any).document = {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({
          imageSmoothingEnabled: false,
          imageSmoothingQuality: 'low',
          drawImage: (_img: unknown, sx: number, sy: number, sw: number, sh: number) => {
            draws.push({ sx, sy, sw, sh });
          },
        }),
        toDataURL: () => 'data:image/jpeg;base64,CROPPED',
      }),
    };
    (globalThis as any).window = {};

    try {
      const face = await faceCropDataUrl('data:image/jpeg;base64,SRC');
      expect(face).toBe('data:image/jpeg;base64,CROPPED');
      // Tighter portrait square avoids side bystanders & bottom watermark (on 390x280 -> side 146, x 122).
      expect(draws[0].sw).toBeLessThanOrEqual(160);
      expect(draws[0].sx).toBeGreaterThanOrEqual(110);

      // Without FaceDetector, 'face' mode returns null (never sends flooded scenery), while 'suit' crops upper-centre portrait.
      expect(await characterCropDataUrl('data:image/jpeg;base64,PAGE', 'face')).toBeNull();
      expect(await characterCropDataUrl('data:image/jpeg;base64,PAGE', 'suit')).toBe('data:image/jpeg;base64,CROPPED');
    } finally {
      (globalThis as any).Image = prevImage;
      (globalThis as any).document = prevDoc;
      (globalThis as any).window = prevWin;
    }
  });
});
