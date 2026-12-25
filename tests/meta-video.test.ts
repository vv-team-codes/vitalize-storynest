import { describe, it, expect, vi, beforeEach } from 'vitest';
const require = (await import('module')).createRequire(import.meta.url);
function mockRes() {
  const res: any = { statusCode: 0, body: null, headers: {} };
  res.setHeader = (k: string, v: string) => { res.headers[k] = v; };
  res.status = (c: number) => { res.statusCode = c; return res; };
  res.json = (o: any) => { res.body = o; return res; };
  res.send = (o: any) => { res.body = o; return res; };
  return res;
}
describe('Meta Muse Video 2 path (mocked, no spend)', () => {
  beforeEach(() => { vi.resetModules(); });
  it('submit routes to Meta /v1/videos with reference image, duration clamped', async () => {
    process.env.META_API_KEY = 'LLM_meta-test-secret';
    delete process.env.OPENROUTER_API_KEY;
    const calls: any[] = [];
    (globalThis as any).fetch = vi.fn(async (u: string, init: any) => {
      calls.push({ u, init });
      return { ok: true, status: 200, json: async () => ({ id: 'vid_abc123', status: 'queued' }) };
    });
    const handler = require('../api/generate-video-openrouter.js');
    const res = mockRes();
    await handler({ method: 'POST', headers: { 'x-forwarded-for': '9.9.9.2' }, url: '/',
      body: { prompt: 'Ram leaps over rocks', duration: 4, aspect_ratio: '16:9',
        image: 'data:image/jpeg;base64,AAAA', identity_lock: true } }, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.job_id).toBe('vid_abc123');
    expect(calls[0].u).toBe('https://api.meta.ai/v1/videos');
    const payload = JSON.parse(calls[0].init.body);
    expect(payload.model).toBe('muse-video-2.0');
    expect(payload.duration).toBe(4);
    expect(payload.ratio).toBe('16:9');
    expect(payload.resolution).toBe('720p');
    expect(payload.reference_images).toEqual([{ image_url: 'data:image/jpeg;base64,AAAA' }]);
    expect(payload).not.toHaveProperty('aspect_ratio');
    expect(payload).not.toHaveProperty('frame_images');
    delete process.env.META_API_KEY;
  });
  it('capabilities + completed status give proxy content URL', async () => {
    process.env.META_API_KEY = 'LLM_meta-test-secret';
    (globalThis as any).fetch = vi.fn(async () => ({
      ok: true, status: 200, json: async () => ({ status: 'completed' }),
    }));
    const handler = require('../api/generate-video-openrouter.js');
    const caps = mockRes();
    await handler({ method: 'GET', headers: {}, url: '/?action=capabilities' }, caps);
    expect(caps.body.has_audio).toBe(true);
    expect(caps.body.durations).toEqual([4, 5, 6, 8]);
    const res = mockRes();
    await handler({ method: 'GET', headers: { host: 'vitalize-storynest.vercel.app' },
      url: '/?action=status&id=vid_abc123' }, res);
    expect(res.body.status).toBe('completed');
    expect(res.body.video_url).toContain('/api/generate-video-openrouter?action=content&id=vid_abc123');
    delete process.env.META_API_KEY;
  });
});

describe('Muse best-quality prompts, progress and downloads (25 Dec 2026)', () => {
  const post = async (body: any, ip: string) => {
    process.env.META_API_KEY = 'LLM_meta-test-secret';
    let payload: any;
    (globalThis as any).fetch = vi.fn(async (_u: string, init: any) => { payload = JSON.parse(init.body); return { ok: true, status: 200, json: async () => ({ id: 'vid_1' }) }; });
    const res = mockRes();
    await require('../api/generate-video-openrouter.js')({ method: 'POST', headers: { 'x-forwarded-for': ip }, url: '/', body }, res);
    delete process.env.META_API_KEY;
    return { res, payload };
  };
  const img = 'data:image/jpeg;base64,AAAA';
  it('keeps a long scene prompt whole and tags both pictures', async () => {
    const scene = 'Aarav lifts both hands. '.repeat(100);
    const { payload } = await post({ prompt: scene + 'LAST WORDS', image: img, character_image: img, duration: 6, identity_lock: true, character_lock: 'Aarav: 8-year-old boy' }, '7.7.7.1');
    expect(payload.prompt).toContain('LAST WORDS');
    expect(payload.prompt).toContain('Aarav: 8-year-old boy');
    expect(payload.prompt).toMatch(/^Open directly on @Image1 .*@Image2 is only a character reference/);
    expect(payload.prompt).toMatch(/No speech/);
    expect(payload.prompt).toMatch(/Highest-quality finish/);
    expect(payload.reference_images).toHaveLength(2);
    expect(payload.duration).toBe(6);
  });
  it('never names a picture that was not sent', async () => {
    expect((await post({ prompt: 'A kite flies.', with_audio: false }, '7.7.7.2')).payload.prompt).not.toMatch(/@Image/);
  });
  it('says "not ready" when Meta refuses the key', async () => {
    process.env.META_API_KEY = 'bad';
    (globalThis as any).fetch = vi.fn(async () => ({ ok: false, status: 401 }));
    vi.useFakeTimers({ now: Date.now() + 3600000 });
    const handler = require('../api/generate-video-openrouter.js');
    const res = mockRes();
    await handler({ method: 'GET', headers: {}, url: '/?action=capabilities' }, res);
    expect(res.body.ready).toBe(false);
    vi.useRealTimers(); delete process.env.META_API_KEY;
  });
  it('the estimated percent always moves forward and never claims 100', async () => {
    const { estimateClipPercent } = await import('../src/engines/videoService');
    const seen = [0, 5, 30, 60, 120, 240, 900].map((s) => estimateClipPercent(s * 1000, 0));
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    expect(seen[0]).toBe(0);
    expect(seen[1]).toBeGreaterThan(0);
    expect(seen[6]).toBeLessThan(100);
  });
  it('animation clip prompts carry the scene, camera and continuity', async () => {
    const { buildClipPrompt, buildStillPrompt } = await import('../src/engines/film/promptAssembler');
    const clip = buildClipPrompt({ styleLine: 'STYLE', identityLock: '', continuity: 'SAMEPLACE', scene: 'Mia leaps to save the kitten', shot: 'WIDESHOT', hasAudio: true });
    for (const w of ['Mia leaps to save the kitten', 'WIDESHOT', 'SAMEPLACE', 'STYLE', 'FACE LOCK']) expect(clip).toContain(w);
    expect(clip.indexOf('Mia leaps')).toBeLessThan(clip.indexOf('FACE LOCK'));
    expect(buildStillPrompt({ identity: 'ID', continuity: 'SAMEPLACE', scene: 'Mia leaps', shot: 'WIDESHOT', hasPrevFrame: true })).toMatch(/Mia leaps.*SAMEPLACE.*WIDESHOT/);
  });
});
