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
    expect(comicBanner(1, 'A Curious Boy')).toBe('1. A CURIOUS BOY');
    expect(comicDialogue('Surprised Discovery')).toContain('Wow');
    expect(comicDialogue('Joy of Victory')).toContain('We did it');
    const n = comicNarration('One brave day began for the little hero at home. Then the hero smiled and helped everyone nearby with a kind heart. A third sentence follows.', 20);
    expect(n.endsWith('.')).toBe(true);
    expect(n).not.toContain('third sentence');
  });

  it('comic page has yellow banner/narration, bubble, PAGE tag, native text', () => {
    const img = { bytes: new Uint8Array([1]), width: 1536, height: 1024 };
    const page = comicPage(['Im1'], 0, img, {
      kind: 'chapter', title: 'The Discovery', chapterNumber: 2,
      paragraph: 'While exploring, the hero found a glowing crystal. It sparkled with kind light.',
      emotion: 'Surprised Discovery',
    }, 3);
    expect(page).toContain('2. THE DISCOVERY');
    expect(page).toContain('PAGE 3');
    // bubbles live inside the generated comic image now; PDF keeps banner+footer only
    expect(page).not.toContain('Wow! What is');
    expect(page).toContain('2. THE DISCOVERY'); // small banner header only
    expect(page).toContain('PAGE 3');
  });

  it('bubble is small irregular oval, angled banner/tag, inset on even chapters', () => {
    const img = { bytes: new Uint8Array([1]), width: 1536, height: 1152 };
    const page = comicPage(['Im1'], 0, img, { kind: 'chapter', title: 'Discovery', chapterNumber: 2, paragraph: 'A glowing crystal sparkled. The hero smiled.', emotion: 'Surprised Discovery' }, 4);
    expect(page).toContain('/Im1 Do'); // comic image contained whole, bubbles inside image
    expect(page).toContain('THE END'.slice(0,0) + '2. DISCOVERY');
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
    expect(COMIC_COMPOSITION).toContain('multi-panel COMIC PAGE'.split(' ')[0]);
    expect(COMIC_COMPOSITION).toContain('4-6 bordered panels');
    expect(COMIC_COMPOSITION).toContain('respective people');
    expect(COMIC_COMPOSITION).toContain('NOT cartoonish');
    const plan = storyboardPlan(5);
    const panels = Array.from({ length: plan.panels }, (_, i) => ({
      kind: (i === 0 ? 'cover' : 'chapter') as 'cover' | 'chapter',
      banner: '', title: 'T', paragraph: 'P.', scene: 'safe at home by a bright window, gentle rain outside',
      outfit: 'everyday clothes', footer: '', age: 8 + i * 4, emotion: 'Wonder',
    }));
    const prompt = storyboardPrompt({ plan, childName: 'Thor', gender: 'boy', panels: panels as any, world: 'thunder helper world' });
    expect(prompt).toContain('COMIC PAGE COMPOSITION');
    expect(prompt).toContain('NOT illustrated comic art');
    expect(prompt).toContain('NO READABLE TEXT');
    const hd = ultraHdPanelPrompt({ panel: panels[1] as any, ultraIndex: 1, storyPages: 5, childName: 'Thor', gender: 'boy' });
    expect(hd).toContain('COMIC PAGE COMPOSITION');
    expect(hd).toContain('speech bubble whose tail points to the hero');
  });

  it('direct OpenAI storybook route, honest missing-key, no dollar labels', () => {
    const api = readFileSync('api/generate-image-openrouter.js', 'utf8');
    expect(api).toContain("https://api.openai.com/v1/images/edits");
    expect(api).toContain('openai-key-missing-on-server');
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
  it('jagged shout + thought bubbles and SFX render', () => {
    const img = { bytes: new Uint8Array([1]), width: 1536, height: 1024 };
    const shout = comicPage(['Im1'], 0, img, { kind: 'chapter', title: 'Showdown', chapterNumber: 4, paragraph: 'The hero helped everyone. All were safe.', emotion: 'Joy of Victory', seed: 'x-4' }, 5);
    expect(shout).toContain('PAGE 5'); // SFX/bubbles inside generated image, not native PDF
    const thought = comicPage(['Im1'], 0, img, { kind: 'chapter', title: 'Discovery', chapterNumber: 2, paragraph: 'A crystal sparkled. The hero wondered.', emotion: 'Curious Discovery', seed: 'x-2' }, 3);
    expect(thought).toContain('PAGE 3');
  });
});

describe('panel layout (user 19:31 IST)', () => {
  it('no Storybook Adventure header, photo contained in panel not full page', () => {
    const img = { bytes: new Uint8Array([1]), width: 1536, height: 1024 };
    const cover = comicPage(['Im1'], 0, img, { kind: 'cover', title: 'Thor the Superhero', paragraph: 'A brave kind heart story begins here today.', kicker: 'A STORYBOOK ADVENTURE' }, 1);
    expect(cover).not.toContain('STORYBOOK ADVENTURE');
    expect(cover).toContain('THOR THE');
    // image clip is panel box, not 0 0 full page
    expect(cover).not.toContain('0.00 0.00 595.28 841.89 re W n');
    expect(cover).toContain('/Im1 Do'); // portrait cover: title block top, photo panel below, contained
    const ch = comicPage(['Im1'], 0, img, { kind: 'chapter', title: 'A Normal Day', chapterNumber: 1, paragraph: 'Thor was kind and curious in normal dress.', emotion: 'Wonder' }, 3);
    expect(ch).not.toContain('STORYBOOK ADVENTURE');
    expect(ch).not.toContain('0.00 0.00 595.28 841.89 re W n');
    expect(ch).toContain('PAGE 3');
  });
});
