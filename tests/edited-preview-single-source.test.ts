// Regression: Ram Black Panther v2 (24 Dec 2026). Edited preview
// chapters must drive storyboard/HD/PDF exactly; no meta link-in,
// no in-image narration duplicate, no stale template scene.
import { describe, expect, it } from 'vitest';
import { approvedStoryPanels, buildContinuousStory, buildStoryBrief } from '../src/data/hybridStory';
import { storyboardPlan, storyboardPrompt, ultraHdPanelPrompt, sanitizeNarration } from '../src/data/storyboardFlow';
import { storyboardPdfPages } from '../src/engines/storyboardPdf';

describe('edited preview is the single source', () => {
  const brief = buildStoryBrief({
    storyType: 'superhero', templateId: 'superhero_origin',
    customInstructions: 'heart-shaped herb chooses Ram as protector',
    chapterCount: 15, characterName: 'Ram',
  });
  const hero = { subject: 'Black Panther', world: 'green kingdom', prop: 'silver claws', outfitAfter: 'black panther suit with silver necklace and claws' };
  const story = buildContinuousStory(brief, 0, hero);
  // Simulate user edits to chapters 1,3,5,6 in preview
  const edited = story.chapters.map((c, i) =>
    i === 2 ? { ...c, paragraph: 'In a quiet garden, Ram discovered a glowing purple heart-shaped herb waiting for him.' }
    : i === 5 ? { ...c, paragraph: 'The heart-shaped herb light surrounded Ram and the black suit appeared for the first time.' }
    : c);
  const panels = approvedStoryPanels({ chapters: edited, title: story.title, childName: 'Ram', hasBackPanel: false, backOutfit: hero.outfitAfter });

  it('no meta link-in anywhere', () => {
    for (const c of edited) expect(c.paragraph).not.toMatch(/same story continued/i);
    expect(sanitizeNarration('After the brave choice, the same story continued. Ram smiled.')).toBe('Ram smiled.');
  });
  it('edited paragraph == panel == PDF narration; scene from edited text', () => {
    const pages = storyboardPdfPages(storyboardPlan(15), story.title, panels, {
      coverTitleLines: [story.title.toUpperCase()], backHeadingLines: ['THE END'],
      backBlurb: 'b', backTaglines: [], childName: 'Ram',
    }).filter((p) => p.kind === 'chapter');
    pages.forEach((p, i) => {
      expect(p.paragraph).toBe(edited[i].paragraph);
      expect(p.titleLines[0]).toBe(edited[i].heading);
      expect(panels[i + 1].scene).toContain(edited[i].paragraph);
    });
    expect(panels[3].scene).toContain('heart-shaped herb');
    expect(panels[3].scene).not.toMatch(/glowing box|helmet/i);
  });
  it('HD prompt: edited story, bubbles only, no narration box, no ledger text to render', () => {
    const prompt = ultraHdPanelPrompt({ panel: panels[3], ultraIndex: 3, storyPages: 15, childName: 'Ram', gender: 'boy' });
    expect(prompt).toContain('heart-shaped herb');
    expect(prompt).toContain('NO narration caption box');
    expect(prompt).not.toMatch(/same story continued/i);
    expect(prompt).toContain('never write continuity or ledger wording');
  });
  it('storyboard prompt carries edited chapters, under cap', () => {
    const plan = storyboardPlan(15);
    const prompt = storyboardPrompt({ plan, childName: 'Ram', gender: 'boy', panels: panels.slice(0, plan.panels) });
    expect(prompt.length).toBeLessThanOrEqual(3800);
    expect(prompt).not.toMatch(/same story continued/i);
  });
});
