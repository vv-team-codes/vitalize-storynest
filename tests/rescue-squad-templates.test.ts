import { describe, expect, it } from 'vitest';
import {
  RESCUE_TEMPLATES,
  buildRescueBrief,
  fillRescueStory,
  findRescueTemplate,
} from '../src/data/rescueSquadTemplates';

const BANNED = /marvel|avenger|\bdc\b|iron man|spider|captain america|\bthor\b|hulk|iron ?heart|black widow|hawkeye|superman|batman|wonder woman|wakanda|stark|shield agent|s\.h\.i\.e\.l\.d/i;

describe('rescue squad templates', () => {
  it('covers flood, thunderstorm and fire with unique ids', () => {
    const ids = RESCUE_TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ['flood', 'thunderstorm', 'fire']) expect(findRescueTemplate(id)).toBeDefined();
  });

  it('each has a 6-page story with text, scene and motion', () => {
    for (const t of RESCUE_TEMPLATES) {
      expect(t.fallback.pages).toHaveLength(6);
      for (const p of t.fallback.pages) {
        expect(p.text && p.scene && p.motion).toBeTruthy();
      }
    }
  });

  it('stays original: no existing superhero names or brands', () => {
    expect(JSON.stringify(RESCUE_TEMPLATES)).not.toMatch(BANNED);
  });

  it('fills the child name everywhere', () => {
    const t = findRescueTemplate('flood')!;
    expect(buildRescueBrief(t, 'Mia')).not.toContain('{name}');
    expect(buildRescueBrief(t, 'Mia')).toContain('Mia');
    expect(JSON.stringify(fillRescueStory(t, 'Mia'))).not.toContain('{name}');
    expect(fillRescueStory(t, '').title).toContain('our hero');
  });
});
