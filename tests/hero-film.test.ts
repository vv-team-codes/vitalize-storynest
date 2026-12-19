// Superhero animated movie (prepared, switched off until the video key is ready).
import { describe, expect, it } from 'vitest';
import { HERO_THEMES } from '../src/data/heroThemes';
import { HERO_FILM_CONFIG, HERO_FILM_SPECS } from '../src/data/heroFilmSpecs';
import { outlineThemeStory, prepareThemeBook } from '../src/engines/heroThemeBook';
import { FILM_PROMPT_CAP, generateThemeFilm, planThemeFilm, type ThemeFilmDeps } from '../src/engines/heroThemeFilm';

const bookFor = (id: string) => prepareThemeBook(outlineThemeStory(HERO_THEMES.find((t) => t.id === id)!), { childName: 'Aarav', gender: 'boy', age: 8, suitColours: 'teal and silver' });

describe('superhero animated movie', () => {
  it('is switched off until the video key is ready', () => {
    expect(HERO_FILM_CONFIG.enabled).toBe(false);
  });

  it('every theme has a film spec and a full movie plan', () => {
    for (const theme of HERO_THEMES) {
      expect(HERO_FILM_SPECS[theme.id], theme.id).toBeTruthy();
      const plan = planThemeFilm(bookFor(theme.id));
      expect(plan.shots.map((s) => s.id)).toEqual(['title', ...Array.from({ length: 12 }, (_, i) => `ch${String(i + 1).padStart(2, '0')}`), 'ending']);
      expect(plan.shots.filter((s) => s.keyMoment).map((s) => s.chapter)).toEqual([6, 10, 11]);
      for (const s of plan.shots) {
        expect(s.motionPrompt.length, `${theme.id} ${s.id}`).toBeLessThanOrEqual(FILM_PROMPT_CAP);
        expect(s.motionPrompt).toContain('teal and silver');
        expect(s.motionPrompt).not.toMatch(/\{hero\}|red-and-gold|gold armor/i);
        expect(s.narration.length).toBeGreaterThan(5);
      }
      expect(plan.totalSec).toBe(12 * HERO_FILM_CONFIG.clipSec + 2 * HERO_FILM_CONFIG.cardSec);
    }
  });

  it('plane movie keeps the filter-friendly big moments', () => {
    const plan = planThemeFilm(bookFor('plane'));
    const climax = plan.shots.find((s) => s.chapter === 10)!;
    expect(climax.motionPrompt).toMatch(/ribbon of golden light/);
    expect(plan.shots.map((s) => s.motionPrompt).join(' ')).not.toMatch(/plunge|falling|crash/i);
  });

  it('makes a movie from the book pictures, and a retry reuses finished clips', async () => {
    const plan = planThemeFilm(bookFor('meteor'));
    const images = Object.fromEntries(plan.shots.map((s) => [s.frameSlot, 'data:image/jpeg;base64,AA']));
    let submits = 0; let failOnce = 'ch05';
    const deps: ThemeFilmDeps = {
      capabilities: async () => ({ durations: [3, 5, 8], hasAudio: false }),
      submitClip: async (req) => { submits++; expect(req.firstFrameImage).toBeTruthy(); expect(req.characterLock).toContain('Aarav'); return { jobId: req.prompt }; },
      waitClip: async (id) => (failOnce && id.includes(plan.shots.find((s) => s.id === failOnce)!.motionPrompt.slice(0, 200)) ? { error: 'failed' as const } : { videoUrl: 'u' }),
      voice: async () => new Blob(['v']),
      fetchBlob: async () => new Blob(['clip']),
      join: async (urls, voices) => { expect(urls).toHaveLength(14); expect(voices.filter(Boolean)).toHaveLength(14); return { blob: new Blob(['movie']), extension: 'mp4' }; },
    };
    const cache = { clips: {}, voices: {} };
    const first = await generateThemeFilm({ plan, images, cache, deps });
    expect('error' in first && first.failed).toEqual(['ch05']);
    failOnce = '';
    const before = submits;
    const second = await generateThemeFilm({ plan, images, cache, deps });
    expect('blob' in second).toBe(true);
    expect(submits - before).toBe(1);
  });
});
