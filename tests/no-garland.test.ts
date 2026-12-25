// No-garland rule (25 Dec 2026): no garland/maala/flower necklace
// around the neck in any storybook or video prompt.
import { describe, expect, it } from 'vitest';
import { COMIC_COMPOSITION, MASTER_PANELS, MASTER_VISUAL, NO_GARLAND_RULE } from '../src/data/comicDesign';
import { STORYBOOK_IMAGE_STYLE, storyboardPlan, storyboardPrompt, ultraHdPanelPrompt, type StoryboardPanel } from '../src/data/storyboardFlow';
import { PICTURE_RULES, buildShortImagePrompt } from '../src/data/storybookEngine';
import { FACE_RULE, buildClipPrompt, buildStillPrompt } from '../src/engines/film/promptAssembler';

const panel = (kind: StoryboardPanel['kind']): StoryboardPanel => ({
  kind, title: 'Chapter 1', paragraph: 'Ram helps a friend in the garden.',
  scene: 'Ram in a garden with a friendly rabbit', outfit: 'normal everyday clothes',
  dialogue: 'I can help!',
} as StoryboardPanel);

describe('no-garland rule', () => {
  it('rule names garland, maala and flower necklace around the neck', () => {
    expect(NO_GARLAND_RULE).toContain('NO GARLAND');
    expect(NO_GARLAND_RULE).toContain('no maala');
    expect(NO_GARLAND_RULE).toContain('no flower necklace');
    expect(NO_GARLAND_RULE).toContain('around the neck');
  });

  it('storybook style prompts carry it', () => {
    for (const s of [MASTER_VISUAL, MASTER_PANELS, COMIC_COMPOSITION, STORYBOOK_IMAGE_STYLE, PICTURE_RULES]) {
      expect(s).toContain('NO GARLAND');
    }
    expect(buildShortImagePrompt({ scene: 'garden', outfit: 'normal clothes' })).toContain('NO GARLAND');
  });

  it('storyboard grid + HD chapter/cover prompts carry it', () => {
    const plan = storyboardPlan(5);
    const panels = [panel('cover'), ...Array.from({ length: 5 }, () => panel('chapter'))];
    const grid = storyboardPrompt({ plan, childName: 'Ram', gender: 'boy', panels });
    expect(grid).toContain('NO GARLAND');
    expect(grid.length).toBeLessThanOrEqual(3800);
    for (const kind of ['chapter', 'cover', 'back'] as const) {
      const p = ultraHdPanelPrompt({ panel: panel(kind), ultraIndex: 1, storyPages: 5, childName: 'Ram', gender: 'boy' });
      expect(p, kind).toContain('NO GARLAND');
      expect(p, kind).toContain('flower necklace');
    }
  });

  it('video clip + still prompts carry it', () => {
    expect(FACE_RULE).toContain('NO GARLAND');
    const clip = buildClipPrompt({ styleLine: 'warm', identityLock: 'same child', continuity: '', scene: 'garden', shot: 'wide', hasAudio: false });
    const still = buildStillPrompt({ identity: 'same child', continuity: '', scene: 'garden', shot: 'wide', hasPrevFrame: false });
    expect(clip).toContain('NO GARLAND');
    expect(still).toContain('NO GARLAND');
  });
});
