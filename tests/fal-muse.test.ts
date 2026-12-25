import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const require = (await import('module')).createRequire(import.meta.url);
const KEY = '0a1b2c3d-0000-4444-8888-abcdefabcdef:0123456789abcdef0123456789abcdef';
const IMG = 'data:image/jpeg;base64,AAAA';
const res = () => { const r: any = { headers: {} }; r.setHeader = (k: string, v: string) => { r.headers[k] = v; }; r.status = (c: number) => { r.statusCode = c; return r; }; r.json = (o: any) => { r.body = o; return r; }; return r; };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const load = (f: string) => { for (const k of Object.keys(require.cache)) if (/[\\/]api[\\/]/.test(k)) delete require.cache[k]; return require(f); };
const call = async (h: any, req: any) => { const r = res(); await h({ headers: { 'x-forwarded-for': '8.8.4.4' }, url: '/', ...req }, r); return r; };

describe('Muse through fal.ai (mocked, no spend)', () => {
  let calls: { u: string; init: any }[];
  const onFetch = (fn: (u: string) => Response) => { (globalThis as any).fetch = vi.fn(async (u: string, init: any) => { calls.push({ u, init }); return fn(u); }); };
  beforeEach(() => { calls = []; delete process.env.FAL_KEY; delete process.env.MUSE_PROVIDER; process.env.META_API_KEY = KEY; delete process.env.OPENROUTER_API_KEY; });
  afterEach(() => { delete process.env.META_API_KEY; delete process.env.FAL_KEY; });

  it('tells a fal key from a Meta key', () => {
    const { museAuth } = load('../api/_muse.js');
    expect(museAuth({ META_API_KEY: KEY }).provider).toBe('fal');
    expect(museAuth({ META_API_KEY: ` ${KEY}\n` })).toEqual({ provider: 'fal', key: KEY });
    expect(museAuth({ META_API_KEY: 'LLM|123|abc' }).provider).toBe('meta');
    expect(museAuth({ META_API_KEY: 'x', FAL_KEY: 'y' })).toEqual({ provider: 'fal', key: 'y' });
    expect(museAuth({ META_API_KEY: `"Key ${KEY}"` }).key).toBe(KEY);
    expect(museAuth({ META_API_KEY: 'plain' }).provider).toBe('fal');
    expect(museAuth({ META_API_KEY: 'plain', MUSE_PROVIDER: 'meta' }).provider).toBe('meta');
    expect(museAuth({ META_API_KEY: 'LLM|1|a', fal_api: KEY })).toEqual({ provider: 'fal', key: KEY });
    expect(museAuth({ FAL_VIDEO_MODEL: 'veo31-fast' })).toBeNull();
    expect(museAuth({})).toBeNull();
  });

  it('makes a talking clip: submit, wait, link', async () => {
    onFetch((u) => u.endsWith('/status') ? reply({ status: 'COMPLETED' }) : u.includes('/requests/') ? reply({ video: { url: 'https://v3b.fal.media/a.mp4' } }) : reply({ request_id: 'abc-1' }));
    const h = load('../api/generate-video-openrouter.js');
    const r = await call(h, { method: 'POST', body: { prompt: 'Leo says: "Welcome!"', speech: true, duration: 13, aspect_ratio: '9:16', image: IMG, character_image: IMG } });
    expect(r.body).toEqual({ job_id: 'fal.abc-1' });
    expect(calls[0].u).toBe('https://queue.fal.run/meta/muse-video-2/reference-to-video');
    expect(calls[0].init.headers.Authorization).toBe(`Key ${KEY}`);
    expect(calls[0].init.headers['X-Fal-Store-IO']).toBe('0');
    const p = JSON.parse(calls[0].init.body);
    expect(p).toMatchObject({ duration: 13, aspect_ratio: '9:16', resolution: '720p', reference_image_urls: [IMG, IMG] });
    expect(Object.keys(p).sort()).toEqual(['aspect_ratio', 'duration', 'prompt', 'reference_image_urls', 'resolution']);
    expect(p.prompt).toContain('@Image1');
    expect(p.prompt).not.toMatch(/no speech/i);
    const s = await call(h, { method: 'GET', url: '/?action=status&id=fal.abc-1' });
    expect(s.body).toEqual({ status: 'completed', progress: 100, video_url: 'https://v3b.fal.media/a.mp4' });
    expect(calls[1].u).toBe('https://queue.fal.run/meta/muse-video-2/requests/abc-1/status');
  });

  it('reports a refusal, an empty balance and a refused key honestly', async () => {
    onFetch((u) => u.endsWith('/status') ? reply({ status: 'COMPLETED' }) : u.includes('/requests/') ? reply({ detail: [{ type: 'content_policy_violation' }] }, 422) : u.includes('pricing') ? reply({}, 401) : reply({ detail: 'User is locked. Reason: Exhausted balance.' }, 403));
    const h = load('../api/generate-video-openrouter.js');
    expect((await call(h, { method: 'GET', url: '/?action=status&id=fal.abc-1' })).body).toEqual({ status: 'failed', reason: 'refused' });
    const bal = await call(h, { method: 'POST', body: { prompt: 'x', image: IMG } });
    expect([bal.statusCode, bal.body.error]).toEqual([402, 'paid_plan_required']);
    expect((await call(h, { method: 'GET', url: '/?action=capabilities' })).body.ready).toBe(false);
  });

  it('draws storybook pictures with the photo and checks the key without spending', async () => {
    onFetch((u) => u.includes('pricing') ? reply({ prices: [] }) : reply({ images: [{ url: 'data:image/jpeg;base64,BBBB' }] }));
    const h = load('../api/generate-image-openrouter.js');
    const r = await call(h, { method: 'POST', body: { prompt: 'scene', storybook: true, aspect_ratio: '9:16', reference_image: IMG } });
    expect(r.statusCode).toBe(200);
    expect(r.body.image).toBe('data:image/jpeg;base64,BBBB');
    expect(r.body.model_used).toBe('muse-image-2');
    expect(calls[0].u).toBe('https://fal.run/meta/muse-image-2/edit');
    expect(calls[0].init.headers.Authorization).toBe(`Key ${KEY}`);
    expect(JSON.parse(calls[0].init.body)).toMatchObject({ image_urls: [IMG], image_size: { width: 1152, height: 2048 }, sync_mode: true });
    delete process.env.OPENAI_API_KEY;
    const k = await call(h, { method: 'GET', url: '/?action=key-status' });
    expect(k.body).toMatchObject({ provider: 'fal', metaKeyValid: true });
    expect(JSON.stringify(k.body)).not.toContain('0123456789abcdef');
  });
});
