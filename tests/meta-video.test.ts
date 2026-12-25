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
    process.env.META_API_KEY = 'meta-test-secret';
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
    process.env.META_API_KEY = 'meta-test-secret';
    (globalThis as any).fetch = vi.fn(async () => ({
      ok: true, status: 200, json: async () => ({ status: 'completed' }),
    }));
    const handler = require('../api/generate-video-openrouter.js');
    const caps = mockRes();
    await handler({ method: 'GET', headers: {}, url: '/?action=capabilities' }, caps);
    expect(caps.body.has_audio).toBe(true);
    expect(caps.body.durations).toEqual([4, 5, 8]);
    const res = mockRes();
    await handler({ method: 'GET', headers: { host: 'vitalize-storynest.vercel.app' },
      url: '/?action=status&id=vid_abc123' }, res);
    expect(res.body.status).toBe('completed');
    expect(res.body.video_url).toContain('/api/generate-video-openrouter?action=content&id=vid_abc123');
    delete process.env.META_API_KEY;
  });
});
