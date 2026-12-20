// Quality checks for a Superhero Storybook story (20 Dec 2026), from the
// person's correction brief on the Rithvik book: no repeated paragraphs,
// clean grammar, every chapter has its own matching pictures, a steady
// everyday -> transforming -> suit order, and no famous brand heroes.
// Pure functions: they run in tests and in the app without any API key.
import type { ThemeStory } from '../data/heroThemeStories';

export interface StoryQcIssue { page?: number; problem: string }

const BRANDS = /\b(marvel|dc comics|avengers?|iron man|spider-?man|superman|batman|wonder woman|hulk|thor|captain america|black panther|aquaman|x-men|wolverine|pixar|disney)\b/i;
const BRANDS_CASED = /\b(The Flash|Thor|Hulk)\b/;
const GENERIC_HEADINGS = /^(action|rescue|alarm|climax|aftermath|danger|plan|warning|help|chase|flight|guide|landing|evacuation|small save|hospital)$/i;
const GRAMMAR: Array<[RegExp, string]> = [
  [/\bcould (has|have|is|can|gentle)\b/i, 'broken "could ..." phrase'],
  [/\b[Ii]n a (giant|huge|busy|sunny|stormy|tropical|valley|forest|hill|mountain|city|bridge)\b[^.]*\b(bridge|road)\b/, '"in a bridge" style phrase'],
  [/\s{2,}/, 'double space'],
  [/(?<!\.)\.\.(?!\.)/, 'double full stop'],
  [/\b(\w+) \1\b/i, 'repeated word'],
  [/(?<!\.\.)[.!?] [a-z]/, 'sentence starts with a small letter'],
  [/\{(?!name\}|suit\})[^}]*\}/, 'unknown placeholder'],
];

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const sentences = (s: string) => s.split(/(?<=[.!?])\s+/).map((x) => x.trim().toLowerCase()).filter((x) => words(x) >= 6);

/** Every problem found in a story; an empty list means it passed. */
export function checkThemeStory(story: ThemeStory, opts: { minWords?: number; maxWords?: number } = {}): StoryQcIssue[] {
  const minWords = opts.minWords ?? 70;
  const maxWords = opts.maxWords ?? 170;
  const out: StoryQcIssue[] = [];
  const pages = story.pages || [];
  if (pages.length < 8 || pages.length > 12) out.push({ problem: `has ${pages.length} pages (8 to 12 needed)` });
  if (!story.cover?.scene || !story.back?.scene || !story.back?.blurb) out.push({ problem: 'cover or back page missing' });

  const seenSentence = new Map<string, number>();
  const seenHeading = new Map<string, number>();
  pages.forEach((pg, i) => {
    const n = i + 1;
    const all = `${story.title} ${pg.heading} ${pg.narration} ${pg.dialogue} ${pg.wide?.scene} ${pg.close?.scene}`;
    const w = words(pg.narration || '');
    if (w < minWords || w > maxWords) out.push({ page: n, problem: `narration has ${w} words (${minWords} to ${maxWords})` });
    if (!/\{name\}/.test(pg.narration)) out.push({ page: n, problem: 'narration never names the hero' });
    if (!/^".+"$/.test((pg.dialogue || '').trim())) out.push({ page: n, problem: 'dialogue line missing or not in quotes' });
    if (!pg.heading || GENERIC_HEADINGS.test(pg.heading.trim())) out.push({ page: n, problem: `weak heading "${pg.heading}"` });
    const h = (pg.heading || '').toLowerCase();
    if (seenHeading.has(h)) out.push({ page: n, problem: `heading repeats page ${seenHeading.get(h)}` }); else seenHeading.set(h, n);
    for (const s of sentences(pg.narration || '')) {
      const prev = seenSentence.get(s);
      if (prev && prev !== n) out.push({ page: n, problem: `repeated sentence from page ${prev}: "${s.slice(0, 60)}"` });
      else seenSentence.set(s, n);
    }
    // Quoted speech may go on with "she said", so check the text around it.
    const prose = (pg.narration || '').replace(/"[^"]*"/g, '""');
    for (const [re, label] of GRAMMAR) if (re.test(prose) || (label !== 'repeated word' && re.test(pg.dialogue))) out.push({ page: n, problem: label });
    if (BRANDS.test(all) || BRANDS_CASED.test(all)) out.push({ page: n, problem: 'mentions a famous brand hero' });
    for (const k of ['wide', 'close'] as const) {
      const p = pg[k];
      if (!p?.scene || !p.acting || !p.camera || !p.light) out.push({ page: n, problem: `${k} picture is incomplete` });
    }
    const shows = (k: 'wide' | 'close') => /\{name\}/.test(`${pg[k]?.scene} ${pg[k]?.acting}`);
    if (!shows('wide') && !shows('close')) out.push({ page: n, problem: 'neither picture shows the hero' });
    if (!shows('close')) out.push({ page: n, problem: 'the close-up does not show the hero' });
    if (pg.wide?.scene && pg.close?.scene && pg.wide.scene === pg.close.scene) out.push({ page: n, problem: 'both pictures have the same scene' });
  });
  // Picture scenes must differ from chapter to chapter.
  const wides = pages.map((p) => (p.wide?.scene || '').slice(0, 80));
  wides.forEach((s, i) => { if (s && wides.indexOf(s) !== i) out.push({ page: i + 1, problem: `big picture repeats page ${wides.indexOf(s) + 1}` }); });
  // Outfit order: everyday at the start, the suit forms on page 3.
  if (pages.length >= 3) {
    if (pages[0].wide.outfit !== 'everyday') out.push({ page: 1, problem: 'page 1 should be in everyday clothes' });
    if (!pages.slice(0, 3).some((p) => p.wide.outfit === 'transforming')) out.push({ problem: 'no transformation picture in the first three pages' });
  }
  return out;
}

/** Short one-line summary, for logs. */
export const qcSummary = (issues: StoryQcIssue[]) =>
  issues.length ? issues.map((i) => `${i.page ? `p${i.page}: ` : ''}${i.problem}`).join('; ') : 'passed';
