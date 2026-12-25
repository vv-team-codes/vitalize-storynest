// Sir, 24 Dec 2026: Ram 15-page PDF "didn't fit the story" (all
// pages) + "design wise not good". Audit: hammer prop appended to
// every chapter scene (hammer close-up in Ch1), generic invented
// reply/person every page, unspecified detail panel, dialogue
// attribution in bubbles, landscape PDF wasting half the page.
import { describe, expect, it } from 'vitest';
import { storyboardPlan, storyboardPrompt, ultraHdPanelPrompt, chapterPanelBeats, chapterReply, spokenLineOnly, STORYBOARD_PROMPT_MAX } from '../src/data/storyboardFlow';
import { buildStoryBrief, planHybridChapters } from '../src/data/hybridStory';
import { COMIC_PAGE } from '../src/data/comicDesign';
import { comicPage } from '../src/engines/comicPdf';

const ch1 = { kind: 'chapter' as const, banner: '', title: 'A Normal Day',
  paragraph: 'Ram was a kind, curious child who loved helping neighbours and asking big questions. Nobody knew an ordinary day was about to become extraordinary.',
  scene: 'the child in normal dress helping neighbours; prop: a thunder hammer; same face identity from the uploaded photo',
  outfit: 'normal everyday clothes only', footer: '', emotion: 'Wonder',
  dialogue: '"I wish I could help everyone," Ram said.' };

describe('story fit + design (sir 24 Dec 2026)', () => {
  it('chapter prompt built from actual chapter, no future prop, no generic reply', () => {
    const hd = ultraHdPanelPrompt({ panel: ch1 as any, ultraIndex: 1, storyPages: 15, childName: 'Ram', gender: 'boy' });
    expect(hd).toContain('STORY FIT');
    expect(hd).toContain('helping neighbours');
    expect(hd).toContain('Beat 1 (opening, main scene setting)');
    expect(hd).toContain('Beat 5 (ending detail, small inset if used)');
    expect(hd).toContain('NO hammer');
    expect(hd).not.toContain('prop: a thunder hammer');
    expect(hd).toContain('"I wish I could help everyone"');
    expect(hd).not.toContain('Ram said"');
    expect(hd).not.toContain('Look at that! Amazing!');
    expect(hd).not.toContain('Thank you! You saved us!');
    expect(hd).toContain('never covers any face');
    expect(hd).toContain('LAYOUT A');
  });
  it('reply only when chapter names another person, line matches story', () => {
    expect(chapterReply(ch1 as any)?.speaker).toContain('neighbour');
    const solo = { ...ch1, paragraph: 'Ram practised flying every morning. Practice made the heart braver.', scene: 'practising flying over rooftops at sunrise' };
    expect(chapterReply(solo as any)).toBeNull();
    const hd = ultraHdPanelPrompt({ panel: solo as any, ultraIndex: 9, storyPages: 15, childName: 'Ram', gender: 'boy' });
    expect(hd).toContain('No second bubble');
    expect(spokenLineOnly('"Wow!" Ram gasped.')).toBe('Wow!');
  });
  it('earned outfit exact, never red/blue or S emblem; layouts vary', () => {
    const earned = { ...ch1, title: 'Helping the Town', outfit: 'silver armour, red cape, thunder hammer',
      paragraph: 'At the busy market, Ram helped everyone carrying and guiding. People smiled.',
      scene: 'helping people at a busy market', dialogue: '"One by one, everyone is safe," Ram said.' };
    const hd = ultraHdPanelPrompt({ panel: earned as any, ultraIndex: 11, storyPages: 15, childName: 'Ram', gender: 'boy' });
    expect(hd).toContain('silver armour, red cape');
    expect(hd).toContain('Never a red-and-blue suit, never an S emblem');
    expect(hd).toContain('busy market');
    expect(hd).toContain('LAYOUT C');
    expect(chapterPanelBeats(earned as any, 'Ram')).toHaveLength(5);
  });
  it('hybrid scenes carry prop only after earned', () => {
    const brief = buildStoryBrief({ storyType: 'superhero', templateId: 'superhero_origin', chapterCount: 15, characterName: 'Ram' });
    const chapters = planHybridChapters(brief, 0, { subject: 'Thor', world: 'town', prop: 'a thunder hammer', outfitAfter: 'silver armour, red cape, thunder hammer' });
    for (const c of chapters.filter((x) => x.outfitPhase === 'normal')) expect(c.scene).not.toContain('prop:');
    for (const c of chapters.filter((x) => x.outfitPhase === 'earned')) expect(c.scene).toContain('prop: a thunder hammer');
  });
  it('storyboard cells story-fit within cap at 15', () => {
    const plan = storyboardPlan(15);
    const panels = Array.from({ length: plan.panels }, (_, i) => ({ ...ch1, kind: i === 0 ? 'cover' : 'chapter', title: `Chapter ${i}`, scene: `unique scene ${i} helping neighbours at place ${i}` }));
    const prompt = storyboardPrompt({ plan, childName: 'Ram', gender: 'boy', panels: panels as any });
    expect(prompt).toContain('STORY FIT');
    expect(prompt.length).toBeLessThanOrEqual(STORYBOARD_PROMPT_MAX);
  });
  it('PDF portrait, chapter image large, exact narration strip below image', () => {
    expect(COMIC_PAGE.h).toBeGreaterThan(COMIC_PAGE.w);
    const img = { bytes: new Uint8Array([1]), width: 1024, height: 1536 };
    const page = comicPage(['Im1'], 0, img, { kind: 'chapter', title: 'A Normal Day', chapterNumber: 1, paragraph: ch1.paragraph, seed: 'Ram-book' }, 3);
    expect(page).toContain('1. A Normal Day');
    expect(page).toContain('kind, curious child'); // exact chapter narration printed from same story object
    const m = page.match(/q ([\d.]+) 0 0 ([\d.]+) -?[\d.]+ -?[\d.]+ cm \/Im1 Do/);
    expect(Number(m![1])).toBeGreaterThan(590); // full-bleed illustration, cream strip reserved below
  });
});
