// User reference 23 Dec 2026: PDF pages like the sent comic
// page (multi-panel, speech bubbles from respective people,
// conversation heads, not cartoonish) - NOT the Aditya PDF
// (single big image + text block + inset).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { storyboardPlan, storyboardPrompt, ultraHdAspectRatio, ultraHdPanelPrompt, STORYBOARD_PROMPT_MAX } from '../src/data/storyboardFlow';
import { comicImageBox, comicPage } from '../src/engines/comicPdf';
import { shortBubbleDialogue } from '../src/data/comicDesign';

const panel = (kind: 'cover' | 'chapter' | 'back') => ({
  kind, banner: '', title: 'The Discovery',
  paragraph: 'Ram found a glowing hammer in the forest. It sparkled with kind light and everyone smiled.',
  scene: 'in a forest clearing holding a glowing hammer, friends nearby',
  outfit: 'normal everyday dress', footer: '', emotion: 'Surprised Discovery',
  dialogue: 'Wow! What is this glowing hammer?',
});

describe('comic page reference design', () => {
  it('chapter HD prompt: full-bleed 1-3 panel illustration, bubbles at top, tails to respective speakers, exact short text', () => {
    const hd = ultraHdPanelPrompt({ panel: panel('chapter') as any, ultraIndex: 1, storyPages: 5, childName: 'Ram', gender: 'boy' });
    expect(hd).toContain('full-bleed rich ILLUSTRATION');
    expect(hd).toContain('1-3 panels maximum');
    expect(hd).toContain('NO panel grid');
    expect(hd).toContain('speech bubble at the TOP');
    expect(hd).toContain('no banner, no title, no page number, no POWER percentage');
    expect(hd).toContain("tail points to the hero's head");
    expect(hd).toContain("tail points to that person's head");
    expect(hd).toContain('respective people');
    expect(hd).toContain('cartoonistic animation illustration');
    expect(hd).toContain('semi-realistic');
    expect(hd).toContain('"Wow! What is this glowing hammer?"');
    expect(hd).toContain('NO narration caption box');
    expect(hd).toContain('no other words');
    expect(hd).not.toContain('SINGLE SCENE ONLY');
    expect(ultraHdAspectRatio('chapter')).toBe('3:4');
  });
  it('cover/back stay single scene no text', () => {
    for (const kind of ['cover', 'back'] as const) {
      const hd = ultraHdPanelPrompt({ panel: panel(kind) as any, ultraIndex: kind === 'cover' ? 0 : 6, storyPages: 5, childName: 'Ram', gender: 'boy' });
      expect(hd).toContain('SINGLE SCENE ONLY');
      expect(hd).toContain('no speech bubbles');
    }
  });
  it('storyboard previews mini comic pages, prompt cap respected at 15', () => {
    const plan = storyboardPlan(15);
    const panels = Array.from({ length: plan.panels }, (_, i) => ({ ...panel(i === 0 ? 'cover' : 'chapter'), age: undefined }));
    const prompt = storyboardPrompt({ plan, childName: 'Ram', gender: 'boy', panels: panels as any });
    expect(prompt).toContain('full-bleed illustration');
    expect(prompt).toContain('respective speakers');
    expect(prompt).toContain('cartoonistic animation illustration');
    expect(prompt.length).toBeLessThanOrEqual(STORYBOARD_PROMPT_MAX);
  });
  it('bubble dialogue capped at 12 words', () => {
    expect(shortBubbleDialogue('one two three four five six seven eight nine ten eleven twelve thirteen').split(' ')).toHaveLength(12);
  });
  it('PDF chapter: full-bleed illustration + cream strip, one image draw, no banner/PAGE tag', () => {
    const img = { bytes: new Uint8Array([1]), width: 1024, height: 1536 };
    const page = comicPage(['Im1'], 0, img, {
      kind: 'chapter', title: 'The Discovery', chapterNumber: 2,
      paragraph: 'Ram found a glowing hammer in the forest. It sparkled with kind light.',
      emotion: 'Surprised Discovery',
    }, 4);
    expect((page.match(/\/Im1 Do/g) || []).length).toBe(1);
    expect(page).toContain('2. The Discovery');
    expect(page).toContain('(4)');
    expect(page).not.toContain('PAGE 4');
    expect(page).not.toContain('A BRAVE'); // no old right-column design panel
    const box = comicImageBox(img, 18, 48, 805, 470);
    expect(box.h).toBeLessThanOrEqual(470);
    expect(box.w / box.h).toBeCloseTo(1024 / 1536, 5); // contained, never cropped/stretched
  });
  it('server allows exact comic text only for chapter comic pages', () => {
    const api = readFileSync('api/generate-image-openrouter.js', 'utf8');
    expect(api).toContain('comic_text');
    expect(api).toContain('COMIC_TEXT_SUFFIX');
    expect(api).toContain('prompt + textSuffix');
    const ultra = readFileSync('src/engines/ultraHd.ts', 'utf8');
    expect(ultra).toContain("comicText: panel.kind === 'chapter'");
  });
});
