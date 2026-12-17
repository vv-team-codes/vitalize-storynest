import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  STORYBOARD_COST_USD_ESTIMATE, panelCropRects, pdfButtonEnabled,
  storyboardButtonLabel, storyboardPlan, storyboardPrompt, type StoryboardPanel,
} from '../src/data/storyboardFlow';

describe('storyboard-first grid', () => {
  it('grid geometry N=5..15, examples exact', () => {
    expect(storyboardPlan(5)).toMatchObject({ cols: 3, rows: 2, panels: 6, hasBackPanel: false });
    expect(storyboardPlan(10)).toMatchObject({ cols: 4, rows: 3, panels: 12, hasBackPanel: true });
    expect(storyboardPlan(15)).toMatchObject({ cols: 4, rows: 4, panels: 16, hasBackPanel: false });
    for (let n = 5; n <= 15; n++) {
      const plan = storyboardPlan(n);
      expect(plan.panels).toBe(plan.cols * plan.rows);
      expect(plan.panels).toBeGreaterThanOrEqual(n + 1);
      expect(plan.panels).toBeLessThanOrEqual(n + 2);
      expect(plan.hasBackPanel).toBe(plan.panels === n + 2);
    }
  });

  it('panel crop order left-to-right top-to-bottom', () => {
    const rects = panelCropRects(3000, 2000, 3, 2, 6);
    expect(rects).toHaveLength(6);
    expect(rects[0].x).toBeLessThan(rects[1].x);
    expect(rects[1].x).toBeLessThan(rects[2].x);
    expect(rects[3].y).toBeGreaterThan(rects[0].y);
    expect(rects[3].x).toBe(rects[0].x);
    expect(rects[5].x).toBeGreaterThan(rects[3].x);
  });

  it('prompt has exact panel count, titles, banners, footers', () => {
    const plan = storyboardPlan(5);
    const panels: StoryboardPanel[] = [
      { kind: 'cover', banner: 'A SUPERHERO ADVENTURE', title: 'RAM THE FLASH', paragraph: 'How Ram helped', scene: 'hero pose', outfit: 'suit', footer: 'A storybook starring Ram' },
      ...Array.from({ length: 5 }, (_, i) => ({
        kind: 'chapter' as const, banner: `CHAPTER ${i + 1} - POWER ${i * 25}% - STAGE`,
        title: `Title ${i + 1}`, paragraph: `Paragraph ${i + 1} text.`,
        scene: `scene ${i + 1}`, outfit: i < 3 ? 'normal clothes' : 'suit',
        footer: `Ram the Flash - Story page ${i + 1} of 5 - Book page ${i + 2} of 6`,
      })),
    ];
    const prompt = storyboardPrompt({ plan, childName: 'Ram', gender: 'boy', panels });
    expect(prompt).toContain('3 columns x 2 rows grid of 6 equal panels');
    expect(prompt).toContain('RAM THE FLASH');
    for (let i = 1; i <= 5; i++) {
      expect(prompt).toContain(`Title ${i}`);
      expect(prompt).toContain(`CHAPTER ${i}`);
      expect(prompt).toContain(`Story page ${i} of 5`);
    }
    expect(prompt).toContain('same face');
    expect(() => storyboardPrompt({ plan, childName: 'Ram', gender: 'boy', panels: panels.slice(0, 5) })).toThrow();
  });

  it('buttons: PDF disabled before storyboard, credits in storyboard label', () => {
    expect(pdfButtonEnabled(false, false)).toBe(false);
    expect(pdfButtonEnabled(true, false)).toBe(true);
    expect(pdfButtonEnabled(true, true)).toBe(false);
    expect(storyboardButtonLabel(false, false)).toContain('Create storyboard (Credits: ~$0.07');
    expect(storyboardButtonLabel(false, true)).toContain('Regenerate storyboard');
    expect(STORYBOARD_COST_USD_ESTIMATE).toBe(0.07);
  });

  it('UI wiring: two buttons both flows, OpenAI pin, no no-text on storyboard', () => {
    const hero = readFileSync('src/pages/SuperheroStoryBookPage.tsx', 'utf8');
    const dream = readFileSync('src/pages/DreamJobStoryBookPage.tsx', 'utf8');
    const api = readFileSync('api/generate-image-openrouter.js', 'utf8');
    for (const src of [hero, dream]) {
      expect(src).toContain('storyboardButtonLabel');
      expect(src).toContain('Create PDF');
      expect(src).toContain('storyboard: true');
      expect(src).toContain('buildStoryboardPdf');
      expect(src).not.toContain('Continue my storybook');
    }
    expect(api).toContain("const STORYBOOK_MODEL = 'openai/gpt-image-2.6-sunburst'");
    expect(api).toContain('storyboard ? prompt : prompt + NO_TEXT_SUFFIX');
  });
});
