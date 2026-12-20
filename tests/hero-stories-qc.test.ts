// Superhero Storybook quality checks (20 Dec 2026, person's Rithvik brief).
// No API key: stories, prompts and a full PDF are built offline.
import { describe, expect, it } from 'vitest';
import { THEME_STORIES } from '../src/data/heroThemeStories';
import { HERO_THEMES } from '../src/data/heroThemes';
import { generateThemeBookImages, outlineThemeStory, prepareThemeBook, themeImageJobs } from '../src/engines/heroThemeBook';
import { checkThemeStory, qcSummary } from '../src/engines/heroStoryQc';
import { buildThemeBookPdf, CLOSING_QUOTE } from '../src/engines/heroThemePdf';
import { jpegFromBytes } from '../src/engines/heroStorybookPdf';
import { HERO_PROMPT_CAP } from '../src/engines/heroStorybookPipeline';

const tinyJpeg = (w: number, h: number) => new Uint8Array([
  0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, (h >> 8) & 255, h & 255, (w >> 8) & 255, w & 255, 0x03,
  1, 0x11, 0, 2, 0x11, 0, 3, 0x11, 0, 0xff, 0xd9,
]);

describe('hand-written stories for all 12 themes', () => {
  it('every theme has a checked hand-written 12-page story', () => {
    for (const t of HERO_THEMES) {
      const s = THEME_STORIES[t.id];
      expect(s, t.id).toBeTruthy();
      expect(s.source).toBe('hand');
      expect(s.pages).toHaveLength(12);
      expect(qcSummary(checkThemeStory(s)), t.id).toBe('passed');
      expect(s.defaultSuitColours).toBe(t.suitColours);
    }
  });

  it('no paragraph or sentence is shared between any two stories either', () => {
    const seen = new Map<string, string>();
    for (const s of Object.values(THEME_STORIES)) for (const pg of s.pages) {
      for (const sen of pg.narration.split(/(?<=[.!?])\s+/).filter((x) => x.split(' ').length >= 8)) {
        const prev = seen.get(sen);
        expect(prev === undefined || prev === s.themeId, `"${sen}" in ${prev} and ${s.themeId}`).toBe(true);
        seen.set(sen, s.themeId);
      }
    }
  });

  it('Collapsing Bridge follows the brief chapter by chapter', () => {
    const s = THEME_STORIES.bridge;
    const p = (n: number) => s.pages[n - 1];
    expect(p(1).narration).toMatch(/little girl/);
    expect(p(1).wide.scene).toMatch(/crack/);
    expect(p(6).wide.scene).toMatch(/school bus/);
    expect(p(7).wide.scene).toMatch(/holding the whole bridge up/);
    expect(p(7).narration).toMatch(/holding up the bridge/);
    expect(p(8).narration).toMatch(/Families walked/);
    expect(p(9).heading).toBe('When It Felt Too Big');
    expect(p(10).wide.scene).toMatch(/holding the cracked road deck level while a yellow school bus/);
    expect(p(11).narration).toMatch(/engineers/);
    expect(p(11).narration).toMatch(/Children ran forward/);
    expect(p(12).wide.outfit).toBe('everyday');
    expect(p(12).wide.scene).toMatch(/window at night/);
    expect(p(12).wide.scene).toMatch(/starry sky/);
  });
});

describe('picture prompts match their own chapter', () => {
  for (const t of HERO_THEMES) {
    it(`${t.id}: each prompt carries its chapter scene, one suit, under the cap`, () => {
      const book = prepareThemeBook(THEME_STORIES[t.id], { childName: 'Rithvik', gender: 'boy', age: 7, suitColours: 'Blue' });
      const jobs = themeImageJobs(book);
      expect(jobs).toHaveLength(26);
      for (const j of jobs) {
        expect(j.prompt.length).toBeLessThanOrEqual(HERO_PROMPT_CAP);
        expect(j.prompt).not.toMatch(/\{name\}|\{suit\}/);
        expect(j.prompt).not.toMatch(/KEY MOMENT/); // the chapter itself is the key moment
        expect(j.prompt).not.toMatch(/red-and-gold/);
      }
      book.story.pages.forEach((pg, i) => {
        const n = String(i + 1).padStart(2, '0');
        const wide = jobs.find((j) => j.slot === `p${n}-wide`)!;
        const close = jobs.find((j) => j.slot === `p${n}-close`)!;
        expect(wide.prompt).toContain(pg.wide.scene.slice(0, 60));
        expect(close.prompt).toContain(pg.close.scene.slice(0, 60));
      });
      const suitPrompts = jobs.filter((j) => /Wardrobe: the hero suit/.test(j.prompt));
      expect(suitPrompts.length).toBeGreaterThan(10);
      for (const j of suitPrompts) expect(j.prompt).toContain('suit in blue');
      expect(book.colours).toBe('blue');
    });
  }
});

describe('backup outline (only if a story were ever missing)', () => {
  it('never repeats a sentence or prints the old grammar errors', () => {
    for (const t of HERO_THEMES) {
      const s = outlineThemeStory(t);
      const issues = checkThemeStory(s, { minWords: 40, maxWords: 200 }).filter((i) => /repeat|could|"in a bridge"|weak heading/.test(i.problem));
      expect(qcSummary(issues), t.id).toBe('passed');
      const text = s.pages.map((p) => p.narration).join(' ');
      expect(text).not.toMatch(/drumbeat|remember forever|could gentle/);
    }
  });
});

describe('full dry run without any API key', () => {
  it('generates every picture with a fake service and builds the 15-page PDF', async () => {
    const img = `data:image/jpeg;base64,${Buffer.from(tinyJpeg(1536, 1024)).toString('base64')}`;
    const book = prepareThemeBook(THEME_STORIES.bridge, { childName: 'Rithvik', gender: 'boy', age: 7, suitColours: 'Blue' });
    const seen: string[] = [];
    const { images, failures } = await generateThemeBookImages({
      book, photo: img, concurrency: 4,
      generate: async (req) => { seen.push(req.slot); return img; },
    });
    expect(failures).toEqual([]);
    expect(Object.keys(images)).toHaveLength(26);
    expect(seen.slice(0, 2).sort()).toEqual(['cover', 'p01-wide']);
    const j = (k: string) => jpegFromBytes(Uint8Array.from(Buffer.from(images[k].split(',')[1], 'base64')));
    const pdf = buildThemeBookPdf(book, {
      photo: j('cover'), cover: j('cover'), back: j('back'),
      pages: book.story.pages.map((_, i) => ({ wide: j(`p${String(i + 1).padStart(2, '0')}-wide`), close: j(`p${String(i + 1).padStart(2, '0')}-close`) })),
    });
    const text = new TextDecoder('latin1').decode(new Uint8Array(await pdf.arrayBuffer()));
    expect(text).toContain('/Count 15');
    for (const s of ['THE END', 'EKIDDY', 'ekiddy.com', CLOSING_QUOTE.slice(0, 30), 'RITHVIK: THE IRON HEART', 'The Final Stand']) expect(text, s).toContain(s);
    expect(text.split(CLOSING_QUOTE.slice(0, 30)).length - 1).toBe(1);
  }, 30000);
});
