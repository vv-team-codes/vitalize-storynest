import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ULTRA_HD_ENABLED, remainingUltraHdIndexes, standardPdfButtonLabel, storyboardKey, storyboardPlan,
  ultraHdComplete,
  ultraHdAdditionalCost, ultraHdAspectRatio, ultraHdButtonLabel, ultraHdEffectiveDpi,
  ultraHdPanelCount, ultraHdPanelPrompt, ultraHdPanels, ultraHdReferenceCropIndex,
  ultraHdRequestId, ultraHdTotalCost, type StoryboardPanel,
} from '../src/data/storyboardFlow';

const panelsFor = (n: number): StoryboardPanel[] => {
  const plan = storyboardPlan(n);
  return [
    { kind: 'cover', age: 30, banner: 'A SUPERHERO ADVENTURE', title: 'RAM THE FLASH', paragraph: 'How Ram helped', scene: 'hero pose over town', outfit: 'hero suit', footer: 'A storybook starring Ram' },
    ...Array.from({ length: n }, (_, i) => ({
      kind: 'chapter' as const, age: 8 + i, banner: `CHAPTER ${i + 1}`,
      title: `Title ${i + 1}`, paragraph: `Paragraph ${i + 1}.`,
      scene: `scene ${i + 1} in the hero world`, outfit: i < 2 ? 'normal clothes' : 'hero suit',
      footer: 'ekiddy.com',
    })),
    ...(plan.hasBackPanel
      ? [{ kind: 'back' as const, age: 30, banner: 'THE END', title: 'THE END', paragraph: 'Blurb.', scene: 'waving to rescued people', outfit: 'hero suit', footer: 'ekiddy.com' }]
      : []),
  ];
};

describe('HD pictures automatic in Create PDF (corrected flow 18 Dec 2026)', () => {
  it('cost labels by page count: additional and total incl storyboard', () => {
    expect(ultraHdPanelCount(5)).toBe(7);
    expect(ultraHdAdditionalCost(5)).toBe(0.49);
    expect(ultraHdAdditionalCost(10)).toBe(0.84);
    expect(ultraHdAdditionalCost(15)).toBe(1.19);
    expect(ultraHdTotalCost(5)).toBe(0.56);
    expect(ultraHdTotalCost(10)).toBe(0.91);
    expect(ultraHdTotalCost(15)).toBe(1.26);
    expect(ultraHdButtonLabel({ storyPages: 5, doneCount: 0, making: false }))
      .toBe('Create PDF (7 HD pictures)');
    expect(ultraHdButtonLabel({ storyPages: 10, doneCount: 0, making: false })).toBe('Create PDF (12 HD pictures)');
    expect(ultraHdButtonLabel({ storyPages: 15, doneCount: 0, making: false })).toBe('Create PDF (17 HD pictures)');
    // Partial: resume charges only remaining; complete: free.
    expect(ultraHdButtonLabel({ storyPages: 5, doneCount: 4, making: false }))
      .toContain('Resume Create PDF (3 remaining HD pictures)');
    expect(ultraHdButtonLabel({ storyPages: 5, doneCount: 7, making: false }))
      .toContain('free — HD pictures already made');
    expect(ultraHdButtonLabel({ storyPages: 5, doneCount: 2, making: true, progressDone: 3 }))
      .toContain('3/7');
    expect(standardPdfButtonLabel).toBe('Create PDF (no extra credits)');
  });

  it('panels always cover + N + back; aspects match PDF boxes; DPI ~219', () => {
    for (const n of [5, 10, 15]) {
      const ultra = ultraHdPanels(panelsFor(n), n);
      expect(ultra).toHaveLength(n + 2);
      expect(ultra[0].kind).toBe('cover');
      expect(ultra[ultra.length - 1].kind).toBe('back');
      expect(ultra.filter((p) => p.kind === 'chapter')).toHaveLength(n);
    }
    expect(ultraHdAspectRatio('cover')).toBe('3:4');
    expect(ultraHdAspectRatio('chapter')).toBe('3:4'); // full portrait comic page
    expect(ultraHdAspectRatio('back')).toBe('3:2');
    expect(ultraHdEffectiveDpi(1536, 178)).toBe(219);
    expect(ultraHdEffectiveDpi()).toBeGreaterThan(200);
    // Synthesised back (5/15) locks to the adult cover crop.
    expect(ultraHdReferenceCropIndex(6, 5, storyboardPlan(5))).toBe(0);
    expect(ultraHdReferenceCropIndex(11, 10, storyboardPlan(10))).toBe(11);
    expect(ultraHdReferenceCropIndex(3, 10, storyboardPlan(10))).toBe(3);
  });

  it('per-panel prompt: age, emotion incl surprised/joy, outfit, no country, no text', () => {
    const n = 5;
    const ultra = ultraHdPanels(panelsFor(n), n);
    const prompts = ultra.map((panel, i) => ultraHdPanelPrompt({
      panel, ultraIndex: i, storyPages: n, childName: 'Ram', gender: 'boy',
      world: 'Flash — lightning, speed trails',
    }));
    prompts.forEach((prompt, i) => {
      expect(prompt).not.toMatch(/at age \d+/);
      expect(prompt).toContain('family-provided reference photo');
      expect(prompt).toContain('reference image 2 is the approved storyboard panel');
      expect(prompt).toContain('NO COUNTRY');
      expect(prompt).toContain('semi-realistic');
      expect(prompt).toContain('Background, materials, tools and props');
      expect(prompt).toContain('specific to this hero/job world');
      expect(prompt).not.toContain('normal comic book illustration');
      expect(prompt).toContain(i === 0 || i === ultra.length - 1 ? 'absolutely no text' : 'Render ONLY those three exact texts');
      expect(prompt).toContain(ultra[i].outfit);
      expect(prompt.length).toBeLessThan(6000); // API prompt cap
    });
    const joined = prompts.join('\n');
    expect(joined).toContain('Surprised Discovery');
    expect(joined).toContain('SURPRISED expression');
    expect(joined).toContain('Joy of Victory');
    expect(joined).toContain('JOY OF VICTORY expression');
    expect(prompts[0]).toContain('Joy of Victory'); // cover
  });

  it('retry reuse: remaining indexes + deterministic request ids per storyboard', () => {
    expect(remainingUltraHdIndexes(['a', null, 'c', null, null, null, null], 5)).toEqual([1, 3, 4, 5, 6]);
    expect(remainingUltraHdIndexes(Array(7).fill('x'), 5)).toEqual([]);
    const key = storyboardKey('data:image/jpeg;base64,AAAA');
    expect(storyboardKey('data:image/jpeg;base64,AAAA')).toBe(key);
    expect(storyboardKey('data:image/jpeg;base64,BBBBBBBB')).not.toBe(key);
    expect(ultraHdRequestId('superhero-123', key, 2)).toBe(ultraHdRequestId('superhero-123', key, 2));
    expect(ultraHdRequestId('superhero-123', key, 2)).not.toBe(ultraHdRequestId('superhero-123', key, 3));
    expect(ultraHdRequestId('superhero-123', key, 2)).toMatch(/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/);
  });

  it('single Create PDF button automatically makes HD pictures; saved sets free', () => {
    expect(ULTRA_HD_ENABLED).toBe(true);
    expect(ultraHdComplete(Array(7).fill('x'), 5)).toBe(true);
    expect(ultraHdComplete(['x', null, 'x', 'x', 'x', 'x', 'x'], 5)).toBe(false);
    const hero = readFileSync('src/pages/SuperheroStoryBookPage.tsx', 'utf8');
    const dream = readFileSync('src/pages/DreamJobStoryBookPage.tsx', 'utf8');
    for (const src of [hero, dream]) {
      // One PDF button, no Ultra HD vs standard choice/confusion.
      expect(src).not.toContain('Create Ultra HD');
      expect(src).not.toContain('standardPdfButtonLabel');
      expect(src).toContain('ultraHdButtonLabel'); // label: Create PDF (Credits: ~$...)
      expect(src).toContain('storyboardImage ? downloadUltraHdPdf() : downloadPdf()');
      expect(src).toContain('generateUltraHdPanels');
      expect(src).toContain('buildUltraHdStoryboardPdf');
      expect(src).toContain('assignPanelEmotions');
      expect(src).toContain('HD pictures are made automatically');
    }
  });
});
