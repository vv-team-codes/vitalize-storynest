// ONE continuous story (user, 24 Dec 2026): never one separate
// story per page; cover = ending scene in final outfit + title;
// preview/storyboard/HD/PDF narration from the SAME story object;
// no meta/instruction leak; no footer crop of bottom panels.
import { describe, expect, it } from 'vitest';
import { buildContinuousStory, buildStoryBrief, sanitizeStoryText } from '../src/data/hybridStory';
import { storyboardPlan, storyboardPrompt, ultraHdPanelPrompt, sanitizeNarration, type StoryboardPanel } from '../src/data/storyboardFlow';
import { storyboardPdfPages } from '../src/engines/storyboardPdf';
import { chapterNarrationStrip, comicImageBox, PAGE_TAG_TOP } from '../src/engines/comicPdf';
import { COMIC_PAGE } from '../src/data/comicDesign';

const brief = () => buildStoryBrief({
  storyType: 'superhero', templateId: 'superhero_origin',
  customInstructions: 'Ram is a chosen protector gaining powers through the heart-shaped herb. Each of the 15 chapters must be unique and dialogue must come from respective people.',
  chapterCount: 15, characterName: 'Ram',
});
const hero = { subject: 'Black Panther', world: 'a hidden green kingdom', prop: 'silver claws', outfitAfter: 'black panther suit with silver necklace and claws' };

describe('one continuous story', () => {
  it('single story object: beginning/middle/ending, sequential chapters with continuity', () => {
    const story = buildContinuousStory(brief(), 0, hero);
    expect(story.chapters).toHaveLength(15);
    expect(story.beginning).toBe(story.chapters[0].paragraph);
    expect(story.ending).toBe(story.chapters[14].paragraph);
    story.chapters.forEach((c, i) => {
      expect(c.continuity.carryOver).toContain('same story');
      expect(c.paragraph).not.toContain('same story continued');
      if (i < 14) expect(c.continuity.nextHook).toContain(story.chapters[i + 1].heading);
    });
  });

  it('no meta/instruction leak in any narration', () => {
    const story = buildContinuousStory(brief(), 0, hero);
    for (const c of story.chapters) {
      expect(c.paragraph).not.toMatch(/Just as requested|must be unique|chapters must/i);
    }
    expect(sanitizeStoryText('Just as requested: each of the 15 chapters must be unique. Ram smiled.')).not.toMatch(/requested|unique/);
    expect(sanitizeNarration('Just as requested: be unique. Ram ran home.')).toBe('Ram ran home.');
    // story element from custom box still woven as story
    expect(story.chapters.map((c) => c.paragraph).join(' ')).toMatch(/heart-shaped herb/i);
  });

  it('cover = ending scene, final outfit, never normal dress', () => {
    const story = buildContinuousStory(brief(), 0, hero);
    expect(story.coverScene).toMatch(/ENDING scene/);
    expect(story.coverScene).toContain(story.chapters[14].heading);
    expect(story.coverOutfit).toContain('black panther suit');
    expect(story.coverOutfit).not.toMatch(/normal/);
    expect(story.backScene).toMatch(/giving back/);
  });

  it('preview narration == PDF narration == HD prompt paragraph (single source)', () => {
    const story = buildContinuousStory(brief(), 0, hero);
    const panels: StoryboardPanel[] = [
      { kind: 'cover', banner: '', title: story.title.toUpperCase(), paragraph: 'cover', scene: story.coverScene, outfit: story.coverOutfit, footer: 'f' },
      ...story.chapters.map((c, i) => ({
        kind: 'chapter' as const, banner: `CHAPTER ${i + 1}`, title: c.heading,
        paragraph: c.paragraph, scene: c.scene, outfit: c.outfit,
        dialogue: c.dialogue, milestone: c.milestone, continuity: c.continuity, footer: 'f',
      })),
    ];
    const plan = storyboardPlan(15);
    const pages = storyboardPdfPages(plan, story.title, panels, {
      coverTitleLines: [story.title.toUpperCase()], backHeadingLines: ['THE END'],
      backBlurb: 'blurb', backTaglines: [], childName: 'Ram',
      // approvedStory deliberately NOT set: single source always
    });
    const chapterPages = pages.filter((p) => p.kind === 'chapter');
    chapterPages.forEach((p, i) => {
      expect(p.paragraph).toBe(story.chapters[i].paragraph);
      expect(p.titleLines[0]).toBe(story.chapters[i].heading);
    });
    const prompt = ultraHdPanelPrompt({ panel: panels[3], ultraIndex: 3, storyPages: 15, childName: 'Ram', gender: 'boy' });
    expect(prompt).toContain(story.chapters[2].paragraph.slice(0, 80));
    expect(prompt).toContain('CONTINUITY LEDGER');
    expect(prompt).toContain('ONE continuous story');
    const coverPrompt = ultraHdPanelPrompt({ panel: panels[0], ultraIndex: 0, storyPages: 15, childName: 'Ram', gender: 'boy' });
    expect(coverPrompt).toContain('COVER = STORY ENDING SCENE');
    expect(coverPrompt).toContain('black panther suit');
  });

  it('storyboard prompt: cover ending rule, continuous story, under cap', () => {
    const story = buildContinuousStory(brief(), 0, hero);
    const plan = storyboardPlan(15);
    const panels: StoryboardPanel[] = [
      { kind: 'cover', banner: '', title: 'T', paragraph: 'p', scene: story.coverScene, outfit: story.coverOutfit, footer: 'f' },
      ...story.chapters.map((c) => ({ kind: 'chapter' as const, banner: '', title: c.heading, paragraph: c.paragraph, scene: c.scene, outfit: c.outfit, footer: 'f' })),
    ].slice(0, plan.panels);
    const prompt = storyboardPrompt({ plan, childName: 'Ram', gender: 'boy', panels });
    expect(prompt.length).toBeLessThanOrEqual(3800);
    expect(prompt).toContain('COVER = story ENDING scene');
    expect(prompt).not.toContain('Cover NORMAL dress');
    expect(prompt).toMatch(/ONE continuous story/);
  });

  it('chapter illustration ~85% above cream strip, page number inside strip', () => {
    const strip = chapterNarrationStrip();
    expect(strip.bottom).toBe(0);
    expect(strip.height / COMIC_PAGE.h).toBeCloseTo(0.15, 2);
    expect(PAGE_TAG_TOP).toBeLessThan(strip.top);
    const img = { bytes: new Uint8Array(), width: 1024, height: 1365 };
    const box = comicImageBox(img, 0, strip.top, COMIC_PAGE.w, COMIC_PAGE.h - strip.top);
    expect(box.y).toBeGreaterThanOrEqual(strip.top);
    expect(box.y + box.h).toBeLessThanOrEqual(COMIC_PAGE.h + 0.01);
  });
});
