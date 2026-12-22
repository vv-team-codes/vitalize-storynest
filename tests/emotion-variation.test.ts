import { describe, expect, it } from 'vitest';
import {
  assignPanelEmotions, seededEmotionArc, storyboardPlan, storyboardPrompt,
  ultraHdPanelPrompt, type StoryboardPanel,
} from '../src/data/storyboardFlow';

const panelsFor = (n: number, world: string): StoryboardPanel[] => {
  const plan = storyboardPlan(n);
  return [
    { kind: 'cover', age: 30, banner: 'A', title: 'RAM THE HERO', paragraph: 'p', scene: `adult hero in ${world}`, outfit: 'suit', footer: 'f' },
    ...Array.from({ length: n }, (_, i) => ({
      kind: 'chapter' as const, age: 8 + i, banner: `CHAPTER ${i + 1}`, title: `T${i + 1}`,
      paragraph: `Paragraph ${i + 1}.`, scene: `${world} moment ${i + 1}: helping a person with a specific problem ${i + 1}`,
      outfit: i < 2 ? 'normal clothes' : 'suit', footer: 'ekiddy.com',
    })),
    ...(plan.hasBackPanel ? [{ kind: 'back' as const, age: 30, banner: 'THE END', title: 'THE END', paragraph: 'b', scene: `adult giving back in ${world}`, outfit: 'suit', footer: 'ekiddy.com' }] : []),
  ];
};

describe('emotion variation (user 18 Dec 2026: same concept every book)', () => {
  it('seeded arcs differ across heroes and across generations of same hero', () => {
    const seq = (seed: string) => seededEmotionArc(10, seed).map((e) => e.key).join(',');
    const seqs = new Set([
      seq('thor-Ram-1'), seq('thor-Ram-2'), seq('flash-Ram-1'),
      seq('doctor-Diya-1'), seq('pilot-Diya-1'), seq('thor-Ram-3'),
    ]);
    expect(seqs.size).toBeGreaterThanOrEqual(5);
    expect(seq('thor-Ram-1')).not.toBe(seq('thor-Ram-2'));
  });

  it('no adjacent repeats, last three distinct, surprised + joy guaranteed', () => {
    for (const n of [5, 10, 15]) {
      for (let s = 0; s < 40; s++) {
        const arc = seededEmotionArc(n, `seed-${s}-${n}`);
        for (let i = 1; i < n; i++) expect(arc[i].key).not.toBe(arc[i - 1].key);
        expect(new Set(arc.slice(-3).map((e) => e.key)).size).toBe(3);
        expect(arc.some((e) => e.key === 'surprised' || e.key === 'amazed')).toBe(true);
        expect(arc.some((e) => e.key === 'joy-of-victory')).toBe(true);
        // Not a fixed smile sequence.
        expect(arc.filter((e) => /smile|joy/i.test(e.expression)).length).toBeLessThan(n);
      }
    }
  });

  it('cover/back distinct, reactions tied to scene content, prompt carries trigger+body', () => {
    const assigned = assignPanelEmotions(panelsFor(5, 'thunder world'), 'thor-Ram-99');
    const cover = assigned[0];
    const chapters = assigned.filter((p) => p.kind === 'chapter');
    chapters.forEach((p, i) => {
      expect(p.reaction).toContain(`moment ${i + 1}`);
      expect(p.bodyLanguage).toBeTruthy();
      expect(p.feeling).toBeTruthy();
      if (i) expect(p.emotion).not.toBe(chapters[i - 1].emotion);
    });
    const prompt = storyboardPrompt({ plan: storyboardPlan(5), childName: 'Ram', gender: 'boy', panels: assigned, world: 'Thor thunder' });
    expect(prompt).toContain('REACTION: face, gaze, hands and posture respond to the visible trigger in this scene');
    expect(prompt).toContain('Posture and gestures:');
    expect(prompt).toContain('never the same image');
    expect(prompt.length).toBeLessThanOrEqual(3800);
    // Cover varies by seed and is not always smiling.
    const covers = new Set(Array.from({ length: 24 }, (_, s) =>
      assignPanelEmotions(panelsFor(5, 'thunder world'), `seed-${s}`)[0].emotion));
    expect(covers.size).toBeGreaterThanOrEqual(4);
    expect(cover.emotion).toBeTruthy();
    // HD panel prompt keeps stored emotion + reaction.
    const hd = ultraHdPanelPrompt({ panel: chapters[2], ultraIndex: 3, storyPages: 5, childName: 'Ram', gender: 'boy' });
    expect(hd).toContain(chapters[2].emotion!);
    expect(hd).toContain('REACTION:');
    expect(hd).toContain('moment 3');
  });
});
