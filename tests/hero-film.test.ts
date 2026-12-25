// Superhero animated movie (prepared, switched off until the video key is ready).
import { describe, expect, it } from 'vitest';
import { HERO_THEMES } from '../src/data/heroThemes';
import { FILM_PROMPTS, HERO_FILM_CONFIG } from '../src/data/heroFilmSpecs';
import { outlineThemeStory, prepareThemeBook, themeImageJobs } from '../src/engines/heroThemeBook';
import { FILM_PROMPT_CAP, generateThemeFilm, movieSlotsFor, planThemeFilm, type ThemeFilmDeps } from '../src/engines/heroThemeFilm';
import { generateThemeBookImages } from '../src/engines/heroThemeBook';

const bookFor = (id: string) => prepareThemeBook(outlineThemeStory(HERO_THEMES.find((t) => t.id === id)!), { childName: 'Aarav', gender: 'boy', age: 8, suitColours: 'teal and silver' });

describe('superhero animated movie', () => {
  it('panel is on; the server says "not ready" until a video key is set', () => {
    expect(HERO_FILM_CONFIG.enabled).toBe(true);
  });

  it('video service end to end with a pretend Kling and a pretend fal.ai', async () => {
    const svc = (await import('../api/generate-video-fal.js')).default as any;
    const call = async (req: any) => { let out: any = {}; const res = { setHeader() {}, status(c: number) { out.c = c; return this; }, json(b: any) { out.b = b; } }; await svc({ headers: {}, ...req }, res); return out; };
    const realFetch = globalThis.fetch;
    const seen: { url: string; init?: any }[] = [];
    let polls = 0;
    globalThis.fetch = (async (url: string, init?: any) => {
      seen.push({ url, init });
      const json = (b: any, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } });
      if (url.includes('klingai.com/v1/videos/image2video/')) return json({ code: 0, data: { task_status: ++polls < 2 ? 'processing' : 'succeed', task_result: { videos: [{ url: 'https://cdn.example/k.mp4' }] } } });
      if (url.includes('klingai.com/v1/videos/image2video')) return json({ code: 0, data: { task_id: 'task_123' } });
      if (url.endsWith('/status')) return json({ status: 'COMPLETED' });
      if (url.includes('queue.fal.run') && init?.method === 'POST') return json({ request_id: 'req-abcdef12' });
      if (url.includes('queue.fal.run')) return json({ video: { url: 'https://cdn.example/f.mp4' } });
      return json({}, 404);
    }) as any;
    const body = { prompt: 'Camera: slow push-in.', image: 'data:image/jpeg;base64,AAAA', duration: 6, negative_prompt: 'blood' };
    try {
      process.env.KLING_ACCESS_KEY = 'ak'; process.env.KLING_SECRET_KEY = 'sk';
      expect((await call({ method: 'GET', url: '/x?action=capabilities' })).b).toMatchObject({ ready: true, durations: [5, 10] });
      const sub = await call({ method: 'POST', url: '/x', body });
      expect(sub.b.job_id).toBe('kling~task_123');
      const sent = JSON.parse(seen[0].init.body);
      expect(sent).toMatchObject({ model_name: 'kling-v2-1', mode: 'std', image: 'AAAA', duration: '5', negative_prompt: 'blood' });
      expect(seen[0].init.headers.Authorization).toMatch(/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/);
      expect((await call({ method: 'GET', url: '/x?action=status&id=kling~task_123' })).b.status).toBe('generating');
      expect((await call({ method: 'GET', url: '/x?action=status&id=kling~task_123' })).b).toMatchObject({ status: 'completed', video_url: 'https://cdn.example/k.mp4' });
      delete process.env.KLING_ACCESS_KEY; delete process.env.KLING_SECRET_KEY;
      process.env.FAL_KEY = 'fk';
      const f = await call({ method: 'POST', url: '/x', body: { ...body, prompt: 'p2' } });
      expect(f.b.job_id).toBe('kling-v3-turbo-std~req-abcdef12');
      expect((await call({ method: 'GET', url: '/x?action=status&id=' + f.b.job_id })).b).toMatchObject({ status: 'completed', video_url: 'https://cdn.example/f.mp4' });
      expect(seen.some((x) => x.url === 'https://queue.fal.run/fal-ai/kling-video/requests/req-abcdef12/status')).toBe(true);
    } finally {
      globalThis.fetch = realFetch; delete process.env.FAL_KEY; delete process.env.KLING_ACCESS_KEY; delete process.env.KLING_SECRET_KEY;
    }
  });

  it('every theme has a film spec and a full movie plan', () => {
    for (const theme of HERO_THEMES) {
      expect(FILM_PROMPTS.themes[theme.id]?.key_moments, theme.id).toHaveLength(3);
      const plan = planThemeFilm(bookFor(theme.id));
      expect(plan.shots.map((s) => s.id)).toEqual(['title', ...Array.from({ length: 12 }, (_, i) => `ch${String(i + 1).padStart(2, '0')}`), 'ending']);
      expect(plan.shots.filter((s) => s.keyMoment).map((s) => s.chapter)).toEqual([6, 10, 11]);
      for (const s of plan.shots) {
        expect(s.motionPrompt.length, `${theme.id} ${s.id}`).toBeLessThanOrEqual(FILM_PROMPT_CAP);
        expect(s.motionPrompt).toContain('teal and silver');
        expect(s.motionPrompt).not.toMatch(/\{|\}|red-and-gold|gold armor|theme sfx|undefined/i);
        expect(s.narration.length).toBeGreaterThan(5);
      }
      expect(plan.totalSec).toBe(FILM_PROMPTS.total_length_sec);
      expect(plan.totalSec).toBe(80);
    }
  });

  it('prompts follow the template order and give every chapter its own shot', () => {
    const plan = planThemeFilm(bookFor('storm'));
    for (const s of plan.shots) {
      expect(s.motionPrompt).toMatch(/^Camera: .+mm.+ Setup: .+ Beat 1 \(0-.+ Beat 2 .+ Light: /);
      expect(s.motionPrompt).toMatch(/Atmosphere: clouds swirling/);
      expect(s.motionPrompt).toMatch(/Sound: .*no speech/);
    }
    expect(new Set(plan.shots.map((s) => s.role)).size).toBe(14);
    for (const s of plan.shots) expect(s.motionPrompt).toMatch(/Best possible animation quality.*Look: /);
    expect(planThemeFilm(bookFor('storm'), { withSound: false }).shots[0].motionPrompt).not.toMatch(/Sound:/);
  });

  it('standalone movie is cartoon in the pictures and in the clips', () => {
    const story = outlineThemeStory(HERO_THEMES.find((t) => t.id === 'storm')!);
    const book = prepareThemeBook(story, { childName: 'Aarav', gender: 'boy', age: 8, look: 'cartoon' });
    for (const j of themeImageJobs(book)) {
      expect(j.prompt).toMatch(/Hand-painted cartoon animation/);
      expect(j.prompt).not.toMatch(/Ultra-realistic|NOT a cartoon|AVOID: cartoon/);
    }
    for (const s of planThemeFilm(book).shots) {
      expect(s.motionPrompt).toMatch(/hand-painted cartoon feature animation/);
      expect(s.motionPrompt).not.toMatch(/photorealistic/);
    }
    expect(themeImageJobs(bookFor('storm'))[0].prompt).toMatch(/Ultra-realistic/);
  });

  it('percent moves while clips render, and a spent limit stops the movie', async () => {
    const plan = planThemeFilm(bookFor('meteor'));
    const images = Object.fromEntries(plan.shots.map((s) => [s.frameSlot, 'data:image/jpeg;base64,AA']));
    const pcts: number[] = []; let submits = 0; let limitAt = 99;
    const deps: ThemeFilmDeps = {
      capabilities: async () => ({ durations: [4, 5, 6, 8], hasAudio: true }),
      submitClip: async (req) => { submits++; expect([4, 6]).toContain(req.duration); return submits >= limitAt ? { error: 'limit' as const } : { jobId: 'j' }; },
      waitClip: async (_id, onP) => { onP(30); onP(60); return { videoUrl: 'u' }; },
      voice: async () => new Blob(['v']), fetchBlob: async () => new Blob(['c']),
      join: async (_c, _v, _p, onP) => { onP(50); return { blob: new Blob(['m']), extension: 'mp4' }; },
    };
    await generateThemeFilm({ plan, images, cache: { clips: {}, voices: {} }, deps, onProgress: (p) => pcts.push(p) });
    expect(pcts).toEqual([...pcts].sort((a, b) => a - b));
    expect(new Set(pcts).size).toBeGreaterThan(30);
    expect(pcts[pcts.length - 1]).toBe(100);
    submits = 0; limitAt = 3;
    const out = await generateThemeFilm({ plan, images, cache: { clips: {}, voices: {} }, deps });
    expect('error' in out && out.error).toBe('limit');
    expect(submits).toBeLessThan(6);
  });

  it('fal.ai video service: inputs match each model, and it waits for a key', async () => {
    const svc = (await import('../api/generate-video-fal.js')).default as any;
    const { MODELS, buildInput } = svc;
    const base = { prompt: 'p', image: 'data:image/jpeg;base64,AA', duration: 6, aspect_ratio: '16:9', with_audio: true, seed: 42 };
    expect(buildInput(MODELS['veo31-fast'], base)).toMatchObject({ prompt: 'p', image_url: base.image, duration: '6s', generate_audio: true, aspect_ratio: '16:9', seed: 42 });
    expect(buildInput(MODELS['veo31-fast'], { ...base, duration: 5 }).duration).toMatch(/^(4|6)s$/);
    const k = buildInput(MODELS['kling-v3-turbo-std'], base);
    expect(k).toEqual({ prompt: 'p', image_url: base.image, duration: '6' });
    let out: any = null;
    const res = { setHeader() {}, status(c: number) { out = { c }; return this; }, json(b: any) { out.b = b; } };
    delete process.env.FAL_KEY;
    await svc({ method: 'POST', url: '/api/generate-video-fal', headers: {}, body: base }, res);
    expect(out).toEqual({ c: 503, b: { error: 'not-configured' } });
    await svc({ method: 'GET', url: '/api/generate-video-fal?action=capabilities', headers: {} }, res);
    expect(out.b).toMatchObject({ ready: false, model: 'kling-v3-turbo-std' });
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

  it('standalone movie: photo + theme draws only the 14 scene pictures, then makes the movie', async () => {
    const book = bookFor('volcano');
    const slots = movieSlotsFor(book);
    expect(slots).toHaveLength(14);
    const asked: string[] = [];
    const { images, failures } = await generateThemeBookImages({ book, photo: 'data:image/jpeg;base64,AA', slots, concurrency: 4,
      generate: async (req) => { asked.push(req.slot); return 'data:image/jpeg;base64,' + req.slot; } });
    expect(failures).toEqual([]);
    expect(asked.sort()).toEqual([...slots].sort());
    expect(asked.some((x) => x.endsWith('-close'))).toBe(false);
    const plan = planThemeFilm(book);
    const deps: ThemeFilmDeps = {
      capabilities: async () => ({ durations: [5, 10], hasAudio: false }),
      submitClip: async (req) => { expect(req.duration).toBe(5); return { jobId: 'j' }; },
      waitClip: async () => ({ videoUrl: 'u' }),
      voice: async (_t, v) => { expect(v).toBe('luna'); return new Blob(['v']); },
      fetchBlob: async () => new Blob(['clip']),
      join: async (urls) => ({ blob: new Blob(urls), extension: 'mp4' }),
    };
    const out = await generateThemeFilm({ plan, images, cache: { clips: {}, voices: {} }, deps, voice: 'luna' });
    expect('blob' in out).toBe(true);
  }, 30000);
});
