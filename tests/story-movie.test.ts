import { describe, expect, it } from 'vitest';
import { KINGDOM_STORY } from '../src/data/kingdomStory';
import { SOLAR_STORY } from '../src/data/solarStory';
import { THEME_STORIES } from '../src/data/heroThemeStories';
import { prepareThemeBook, themeImageJobs } from '../src/engines/heroThemeBook';
import { generateThemeFilm } from '../src/engines/heroThemeFilm';
import { layoutScene, movieCaptions, movieTimings, planStoryMovie, storyMovieSlots, titleLines } from '../src/engines/storyMovie';

const child = { childName: 'Asha', gender: 'girl' as const, age: 7, look: 'cartoon' as const };
const book = (s: typeof KINGDOM_STORY) => prepareThemeBook(s, child);

describe('story movie in the format of the sample video', () => {
  for (const s of [KINGDOM_STORY, SOLAR_STORY, ...Object.values(THEME_STORIES)]) {
    it(`${s.themeId}: about 90 s, upright, talking, complete prompts`, () => {
      const b = book(s);
      const p = planStoryMovie(b);
      expect(p.ratio).toBe('9:16');
      expect(p.shots).toHaveLength(8);
      expect(p.totalSec).toBeGreaterThan(70);
      expect(p.totalSec).toBeLessThan(115);
      for (const x of p.shots) {
        expect(x.motionPrompt.length).toBeLessThan(2900);
        expect(x.narration).not.toMatch(/\b(Dr|Mr|Mrs)\.$/);
        expect(x.motionPrompt + x.narration).not.toMatch(/\{name\}|\{suit\}|undefined/);
        for (const l of x.lines || []) {
          expect(x.motionPrompt.split(`"${l.line}"`)).toHaveLength(2);
          expect(l.end).toBeLessThanOrEqual(x.durationSec);
        }
      }
      expect(p.shots.filter((x) => x.lines?.length).length).toBeGreaterThanOrEqual(6);
      const jobs = themeImageJobs(b).map((j) => j.slot);
      for (const slot of storyMovieSlots(b)) expect(jobs).toContain(slot);
    });
  }

  it('fits each scene to the recorded narrator, captions never overlap and name the speaker', () => {
    const p = planStoryMovie(book(KINGDOM_STORY));
    const scene = p.shots[1];
    const fitted = scene.fit!(6);
    expect(fitted.lines![0].start).toBeGreaterThan(6);
    expect(layoutScene(30, []).durationSec).toBe(15);
    const cues = movieCaptions(p, movieTimings(p, p.shots.map((s) => s.durationSec), p.shots.map(() => 3)));
    for (let i = 1; i < cues.length; i++) expect(cues[i].start).toBeGreaterThanOrEqual(cues[i - 1].end);
    expect(cues.map((c) => c.lines.join(' '))).toContain('Professor Hoot: "We have been waiting for you, Asha."');
    expect(titleLines('Asha and the Kingdom of Talking Animals').map((l) => l.tone)).toEqual(['gold', 'white', 'mint']);
  });

  it('fetches ordered clips again instead of buying them, and calms a refused scene', async () => {
    const plan = planStoryMovie(book(THEME_STORIES.train));
    const saved = Object.fromEntries(plan.shots.filter((x) => x.id !== 'ch03').map((x) => [x.id, `old-${x.id}`]));
    const orders: { prompt: string; ref: boolean }[] = [];
    let kept: Record<string, string> = {};
    const run = (cancel = false) => generateThemeFilm({
      plan, images: Object.fromEntries(plan.shots.map((x) => [x.frameSlot, 'data:image/jpeg;base64,AA'])), cache: { clips: {}, voices: {}, jobs: { ...saved } },
      onJobs: (j) => { kept = j; }, isCancelled: () => cancel && orders.length > 0,
      deps: {
        capabilities: async () => ({ durations: [8], hasAudio: true, durationRange: [4, 30] }),
        submitClip: async (r) => { orders.push({ prompt: r.prompt, ref: !!r.characterImage }); return { jobId: `new-${orders.length}` }; },
        waitClip: async (id, _p, stopped) => (stopped() ? { error: 'cancelled' as const } : id === 'new-1' || id === 'new-2' ? { error: 'failed' as const } : { videoUrl: id }),
        voice: async () => null, fetchBlob: async (u) => new Blob([u]), join: async () => ({ blob: new Blob(['m']), extension: 'mp4' }),
      },
    });
    expect(await run()).toHaveProperty('blob');
    expect(orders).toHaveLength(3);
    expect(orders[1].prompt).toContain('one gentle continuous shot');
    expect(orders[1].prompt).toContain('faster than the express');
    expect(orders[2].ref).toBe(false);
    expect(kept).toEqual({ ...saved, ch03: 'new-3' });
    orders.length = 0; // leaving the page mid-clip keeps its order
    expect(await run(true)).toHaveProperty('error', 'cancelled');
    expect(kept.ch03).toBe('new-1');
  });
});
