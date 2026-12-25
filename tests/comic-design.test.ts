// Comic design (user reference 18 Dec 2026 17:04 IST Sky
// Guardian): realistic photo panels, yellow banner/narration,
// speech bubble dialogue, PAGE tag, landscape. Direct OpenAI
// storybook route, no OpenRouter fallback, no invented price.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { COMIC_COMPOSITION, COMIC_PAGE, comicBanner, comicDialogue, comicNarration } from '../src/data/comicDesign';
import { comicPage, comicStyle, COMIC_PALETTES } from '../src/engines/comicPdf';
import { storyboardPrompt, storyboardPlan, ultraHdPanelPrompt, storyboardButtonLabel, ultraHdButtonLabel } from '../src/data/storyboardFlow';

describe('comic design', () => {
  it('portrait page, banner, dialogue, narration complete sentences', () => {
    expect(COMIC_PAGE.h).toBeGreaterThan(COMIC_PAGE.w); // portrait A4, reference page
    expect(comicBanner(1, 'A Curious Boy')).toBe('1. A Curious Boy'); // reference cream strip
    expect(comicDialogue('Surprised Discovery')).toContain('Wow');
    expect(comicDialogue('Joy of Victory')).toContain('We did it');
    const n = comicNarration('One brave day began for the little hero at home. Then the hero smiled and helped everyone nearby with a kind heart. A third sentence follows.', 20);
    expect(n.endsWith('.')).toBe(true);
    expect(n).not.toContain('third sentence');
  });

  it('reference design: cream strip chapter head + narration + page number, no banner/PAGE tag', () => {
    const img = { bytes: new Uint8Array([1]), width: 1536, height: 1024 };
    const page = comicPage(['Im1'], 0, img, {
      kind: 'chapter', title: 'The Discovery', chapterNumber: 2,
      paragraph: 'While exploring, the hero found a glowing crystal. It sparkled with kind light.',
      emotion: 'Surprised Discovery',
    }, 3);
    expect(page).toContain('2. The Discovery');
    expect(page).not.toContain('PAGE 3');
    expect(page).toContain('(3)'); // page number bottom-right in cream strip
    // bubbles live inside the generated comic image now; PDF keeps banner+footer only
    expect(page).not.toContain('Wow! What is');
    expect(page).toContain('2. The Discovery'); // cream-strip head only, no dark banner
  });

  it('chapter illustration full-bleed above cream strip', () => {
    const img = { bytes: new Uint8Array([1]), width: 1536, height: 1152 };
    const page = comicPage(['Im1'], 0, img, { kind: 'chapter', title: 'Discovery', chapterNumber: 2, paragraph: 'A glowing crystal sparkled. The hero smiled.', emotion: 'Surprised Discovery' }, 4);
    expect(page).toContain('/Im1 Do'); // comic image contained whole, bubbles inside image
    expect(page).toContain('2. Discovery');
  });

  it('per-page design variation is seeded, varied, stable', () => {
    const styles = Array.from({ length: 12 }, (_, i) => comicStyle(`Thor-chapter-${i + 1}`));
    expect(new Set(styles.map((s) => s.palette.name)).size).toBeGreaterThan(2); // muted professional palettes, one per book
    expect(COMIC_PALETTES.length).toBeGreaterThanOrEqual(4);
    expect(comicStyle('Thor-chapter-1')).toEqual(comicStyle('Thor-chapter-1'));
    expect(new Set(styles.map((s) => s.bannerShape)).size).toBeGreaterThan(1);
    expect(new Set(styles.map((s) => s.bubbleShape)).size).toBeGreaterThan(1);
  });

  it('prompts order comic composition, image-only, realistic not illustrated', () => {
    expect(COMIC_COMPOSITION).toContain('full-bleed rich illustration');
    expect(COMIC_COMPOSITION).toContain('1-3 panels maximum');
    expect(COMIC_COMPOSITION).toContain('Speech bubbles at the TOP');
    expect(COMIC_COMPOSITION).toContain('NO banner');
    expect(COMIC_COMPOSITION).toContain('respective people');
    expect(COMIC_COMPOSITION).toContain('cartoonistic animation illustration');
    const plan = storyboardPlan(5);
    const panels = Array.from({ length: plan.panels }, (_, i) => ({
      kind: (i === 0 ? 'cover' : 'chapter') as 'cover' | 'chapter',
      banner: '', title: 'T', paragraph: 'P.', scene: 'safe at home by a bright window, gentle rain outside',
      outfit: 'everyday clothes', footer: '', age: 8 + i * 4, emotion: 'Wonder',
    }));
    const prompt = storyboardPrompt({ plan, childName: 'Thor', gender: 'boy', panels: panels as any, world: 'thunder helper world' });
    expect(prompt).toContain('COMIC PAGE COMPOSITION');
    expect(prompt).toContain('cartoonistic animation illustration');
    expect(prompt).toContain('NO READABLE TEXT');
    const hd = ultraHdPanelPrompt({ panel: panels[1] as any, ultraIndex: 1, storyPages: 5, childName: 'Thor', gender: 'boy' });
    expect(hd).toContain('COMIC PAGE COMPOSITION');
    expect(hd).toContain('speech bubble whose tail points to the hero');
  });

  it('Meta primary storybook route, OpenAI fallback, honest missing-key, no dollar labels', () => {
    const api = readFileSync('api/generate-image-openrouter.js', 'utf8');
    expect(api).toContain("https://api.openai.com/v1/images/edits");
    expect(api).toContain('https://api.meta.ai/v1/images/edits');
    expect(api).toContain('muse-image-2.0');
    expect(api).toContain('meta-and-openai-keys-missing-on-server');
    expect(api).toContain('OPENAI_STORYBOOK_IMAGE_MODEL');
    expect(storyboardButtonLabel(false, false)).not.toContain('$');
    expect(ultraHdButtonLabel({ storyPages: 5, doneCount: 0, making: false })).toBe('Create PDF (7 HD pictures)');
  });
});

describe('master system prompt (18 Dec 2026 17:28 IST)', () => {
  it('face identity + age growth, expressions, story/visual/panel rules in prompts', async () => {
    const { MASTER_FACE_IDENTITY, comicBubbleKind, comicSfx, comicLayout } = await import('../src/data/comicDesign');
    expect(MASTER_FACE_IDENTITY).toContain('HIGHEST PRIORITY');
    expect(comicBubbleKind('Joy of Victory')).toBe('shout');
    expect(comicBubbleKind('Curious Discovery')).toBe('thought');
    expect(comicBubbleKind('Proud Achievement')).toBe('dialogue');
    expect(comicSfx('Surprised Discovery')).toBe('WOW!');
    expect(new Set(Array.from({length:12},(_,i)=>comicLayout(`p-${i}`).inset)).size).toBeGreaterThan(1);
    const plan = storyboardPlan(5);
    const panels = Array.from({ length: plan.panels }, (_, i) => ({
      kind: (i === 0 ? 'cover' : 'chapter') as 'cover' | 'chapter',
      banner: '', title: 'T', paragraph: 'P.', scene: 'safe at home by a bright window, gentle rain outside',
      outfit: 'everyday clothes', footer: '', emotion: 'Wonder', age: i===0?30:8+i*5,
    }));
    const prompt = storyboardPrompt({ plan, childName: 'Mark', gender: 'boy', panels: panels as any, world: 'hero world' });
    expect(prompt).toContain('grows up VISIBLY');
    expect(prompt).toContain('cover and back cover clearly adult');
    expect(prompt).toContain('semi-realistic');
    expect(prompt).not.toMatch(/\b(fear|pain|crying|shouting|anger)\b/i);
    expect(prompt).toContain('NATURAL EXPRESSIONS');
    expect(prompt).toContain('STORY ENGINE');
    expect(prompt).toContain('PANEL DESIGN');
    expect(prompt.length).toBeLessThanOrEqual(3800);
    const noAge = storyboardPrompt({ plan, childName: 'Mark', gender: 'boy', panels: panels.map((x:any)=>({...x, age: undefined})) as any, world: 'hero world' });
    expect(noAge).toContain('SAME AGE IDENTITY'); expect(noAge).toContain('never an adult');
    const hd = ultraHdPanelPrompt({ panel: panels[1] as any, ultraIndex: 1, storyPages: 5, childName: 'Mark', gender: 'boy' });
    expect(hd).toContain('FACE IDENTITY - HIGHEST PRIORITY');
    expect(hd).toContain('NATURAL EXPRESSIONS');
  });
  it('occupation growth prompt still grows up', () => {
    const plan = storyboardPlan(5);
    const panels = Array.from({ length: plan.panels }, (_, i) => ({
      kind: (i === 0 ? 'cover' : 'chapter') as 'cover' | 'chapter',
      banner: '', title: 'T', paragraph: 'P.', scene: 'at a workplace', outfit: 'uniform', footer: '', age: 8 + i * 5, emotion: 'Wonder',
    }));
    const prompt = storyboardPrompt({ plan, childName: 'Ram', gender: 'boy', panels: panels as any, world: 'doctor world' });
    expect(prompt).toContain('grows up VISIBLY');
  });
  it('chapter pages render cream strip + page number (bubbles baked in image)', () => {
    const img = { bytes: new Uint8Array([1]), width: 1536, height: 1024 };
    const shout = comicPage(['Im1'], 0, img, { kind: 'chapter', title: 'Showdown', chapterNumber: 4, paragraph: 'The hero helped everyone. All were safe.', emotion: 'Joy of Victory', seed: 'x-4' }, 5);
    expect(shout).toContain('4. Showdown'); expect(shout).toContain('(5)'); expect(shout).not.toContain('PAGE 5');
    const thought = comicPage(['Im1'], 0, img, { kind: 'chapter', title: 'Discovery', chapterNumber: 2, paragraph: 'A crystal sparkled. The hero wondered.', emotion: 'Curious Discovery', seed: 'x-2' }, 3);
    expect(thought).toContain('2. Discovery'); expect(thought).toContain('(3)');
  });
});

describe('reference PDF layout (25 Dec 2026)', () => {
  it('cover full-page illustration + big title top; chapter full-bleed ~85% + cream strip', () => {
    const img = { bytes: new Uint8Array([1]), width: 1536, height: 1024 };
    const cover = comicPage(['Im1'], 0, img, { kind: 'cover', title: 'Thor the Superhero', paragraph: 'A brave kind heart story begins here today.', kicker: 'A STORYBOOK ADVENTURE' }, 1);
    expect(cover).not.toContain('STORYBOOK ADVENTURE');
    expect(cover).toContain('Thor the');
    expect(cover).toContain('0.00 0.00 595.28 841.89 re W n'); // full-page cover illustration
    expect(cover).toContain('/Im1 Do');
    const ch = comicPage(['Im1'], 0, img, { kind: 'chapter', title: 'A Normal Day', chapterNumber: 1, paragraph: 'Thor was kind and curious in normal dress.', emotion: 'Wonder' }, 3);
    expect(ch).not.toContain('STORYBOOK ADVENTURE');
    expect(ch).not.toContain('0.00 0.00 595.28 841.89 re W n');
    expect(ch).toContain('1. A Normal Day'); expect(ch).toContain('(3)'); expect(ch).not.toContain('PAGE 3');
  });
});
